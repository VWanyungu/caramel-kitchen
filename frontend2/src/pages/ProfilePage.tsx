import { Calendar, CreditCard, Diamond, Heart, Settings } from "lucide-react";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/useAuth";
import type { AuthUser } from "../auth/types";
import { Button } from "../components/ui";
import { usePremiumModal } from "../context/PremiumModalContext";
import { ApiError, apiGet, apiPut } from "../lib/api";

type ProfileTab = "recipes" | "meal_plans" | "billing" | "settings";

interface SavedRecipe {
  recipe: { id: string; title: string; thumbnail_url: string | null };
}

interface MealPlan {
  id: string;
  name: string | null;
  goal_type: string;
  week_start: string;
  week_end: string;
  calorie_target: number | null;
  is_active: boolean;
}

interface Subscription {
  plan: string;
  status: string;
  current_period_end: string | null;
}

const PILL =
  "inline-flex items-center justify-center rounded-full px-5 py-2.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-caramel";
const PRIMARY_LINK = `${PILL} bg-caramel text-white hover:bg-caramel/90`;
const QUIET_LINK = `${PILL} bg-surface text-ink hover:bg-caramel/10`;
const LABEL = "mb-1.5 block text-xs font-semibold text-muted";

const humanize = (s: string) =>
  s.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, {
    dateStyle: "medium",
    timeZone: "UTC",
  });

const errorText = (e: unknown) =>
  e instanceof ApiError
    ? e.message
    : "Could not reach the kitchen. Check your connection and try again.";

function useLoad<T>(path: string | null) {
  const [state, setState] = useState<{ data?: T; error?: unknown }>({});
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!path) return;
    let live = true;
    apiGet<{ data: T }>(path).then(
      ({ data }) => live && setState({ data }),
      (error: unknown) => live && setState({ error }),
    );
    return () => {
      live = false;
    };
  }, [path, attempt]);

  const retry = () => {
    setState({});
    setAttempt((n) => n + 1);
  };

  return { ...state, retry };
}

function LoadState({ error, retry }: { error?: unknown; retry: () => void }) {
  if (!error) {
    return (
      <p role="status" className="py-12 text-center text-sm text-muted">
        Loading…
      </p>
    );
  }
  return (
    <div role="alert" className="card space-y-4 text-center">
      <p className="text-sm text-red-600 dark:text-red-400">
        {errorText(error)}
      </p>
      <Button variant="outline" size="sm" onClick={retry}>
        Try again
      </Button>
    </div>
  );
}

function SectionHeader(props: {
  title: string;
  text: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <h2 className="font-display text-2xl font-bold text-ink">
          {props.title}
        </h2>
        <p className="mt-1 text-sm text-muted">{props.text}</p>
      </div>
      {props.children}
    </div>
  );
}

function EmptyState(props: {
  title: string;
  text: string;
  children: ReactNode;
}) {
  return (
    <div className="card space-y-4 text-center">
      <h3 className="font-display text-lg font-bold">{props.title}</h3>
      <p className="mx-auto max-w-sm text-sm text-muted">{props.text}</p>
      {props.children}
    </div>
  );
}

export function ProfilePage() {
  const { user, status } = useAuth();

  if (status === "loading") {
    return (
      <main className="page">
        <p role="status" className="text-center text-sm text-muted">
          Loading…
        </p>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="page text-center">
        <h1 className="page-title">Your profile</h1>
        <p className="mt-4 mb-8 text-sm text-muted">
          Sign in to see your saved recipes, meal plans and membership.
        </p>
        <Link to="/login" state={{ from: { pathname: "/profile" } }} className={PRIMARY_LINK}>
          Sign in
        </Link>
      </main>
    );
  }

  return <Profile key={user.id} user={user} />;
}

function Profile({ user }: { user: AuthUser }) {
  const { isPremium, openPremiumModal } = usePremiumModal();
  const [activeTab, setActiveTab] = useState<ProfileTab>("recipes");

  // The auth context is only loaded once, so refetch to pick up earlier edits.
  const me = useLoad<AuthUser>("/me");
  const [edited, setEdited] = useState<Pick<AuthUser, "name" | "avatar_url">>();
  const profile = edited ?? me.data ?? user;

  const saved = useLoad<SavedRecipe[]>("/me/saved?limit=50");
  // Each save is its own row on the backend, so the same recipe can repeat.
  const recipes = saved.data && [
    ...new Map(saved.data.map((s) => [s.recipe.id, s.recipe])).values(),
  ];
  const plans = useLoad<MealPlan[]>(isPremium ? "/meal-plans" : null);
  const sub = useLoad<Subscription>("/subscription");
  const noSubscription =
    sub.error instanceof ApiError && sub.error.status === 404;

  const [formStatus, setFormStatus] = useState<{ ok?: string; error?: string }>(
    {},
  );
  const [saving, setSaving] = useState(false);
  const [portalError, setPortalError] = useState<string>();
  const [openingPortal, setOpeningPortal] = useState(false);

  const handleSaveProfile = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const next = {
      name: String(form.get("name")).trim(),
      avatar_url: String(form.get("avatar_url")).trim() || null,
    };
    setSaving(true);
    setFormStatus({});
    try {
      await apiPut("/me", next);
      setEdited(next);
      setFormStatus({ ok: "Profile saved." });
    } catch (error) {
      setFormStatus({ error: errorText(error) });
    } finally {
      setSaving(false);
    }
  };

  const openPortal = async () => {
    setOpeningPortal(true);
    setPortalError(undefined);
    try {
      const { data } = await apiGet<{ data: { portal_url: string } }>(
        "/subscription/portal",
      );
      window.location.assign(data.portal_url);
    } catch (error) {
      setPortalError(errorText(error));
      setOpeningPortal(false);
    }
  };

  const tabs = [
    { id: "recipes", label: "Saved recipes", Icon: Heart, count: recipes?.length },
    { id: "meal_plans", label: "Meal plans", Icon: Calendar, count: plans.data?.length },
    { id: "billing", label: "Billing", Icon: CreditCard },
    { id: "settings", label: "Settings", Icon: Settings },
  ] as const;

  return (
    <main className="page !pt-8 font-sans text-ink">
      <header className="overflow-hidden rounded-3xl border border-line bg-canvas shadow-xs">
        <div className="h-40 sm:h-56">
          <img src="/hero.jpg" alt="" className="h-full w-full object-cover" />
        </div>
        <div className="flex flex-col items-center gap-4 px-6 pb-8 text-center sm:flex-row sm:items-end sm:px-10 sm:text-left">
          <div className="relative -mt-14 flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface font-display text-4xl font-bold text-caramel shadow-md">
            {profile.avatar_url ? (
              <img
                src={profile.avatar_url}
                alt=""
                className="h-full w-full object-cover"
              />
            ) : (
              <span aria-hidden="true">{profile.name.charAt(0)}</span>
            )}
          </div>
          <div className="min-w-0 flex-1 sm:pt-4">
            <h1 className="font-display text-3xl font-bold tracking-tight break-words">
              {profile.name}
            </h1>
            <p className="mt-1 text-sm break-all text-subtle">{user.email}</p>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => setActiveTab("settings")}
              className={`${QUIET_LINK} cursor-pointer`}
            >
              Edit profile
            </button>
            <Link to="/taste-survey" className={QUIET_LINK}>
              Taste survey
            </Link>
            <Link to="/premium" className={`${PRIMARY_LINK} gap-1.5`}>
              <Diamond size={13} />
              {isPremium ? `${humanize(user.subscription_tier)} plan` : "Upgrade"}
            </Link>
          </div>
        </div>
      </header>

      <nav
        aria-label="Profile sections"
        className="mt-6 grid grid-cols-2 gap-1 rounded-3xl bg-surface p-1 sm:flex sm:w-fit sm:rounded-full"
      >
        {tabs.map(({ id, label, Icon, ...tab }) => (
          <button
            key={id}
            type="button"
            aria-pressed={activeTab === id}
            onClick={() => setActiveTab(id)}
            className={`${PILL} cursor-pointer gap-2 whitespace-nowrap ${
              activeTab === id
                ? "bg-canvas text-ink shadow-xs"
                : "text-muted hover:text-ink"
            }`}
          >
            <Icon size={16} />
            {label}
            {"count" in tab && tab.count !== undefined && ` (${tab.count})`}
          </button>
        ))}
      </nav>

      {activeTab === "recipes" && (
        <section className="reveal mt-10 space-y-6">
          <SectionHeader
            title="Saved recipes"
            text="Everything you've bookmarked to cook."
          >
            <Link to="/browse" className={QUIET_LINK}>
              Explore more
            </Link>
          </SectionHeader>

          {!recipes ? (
            <LoadState error={saved.error} retry={saved.retry} />
          ) : recipes.length === 0 ? (
            <EmptyState
              title="No saved recipes yet"
              text="Browse our dishes and bookmark your favorites."
            >
              <Link to="/browse" className={PRIMARY_LINK}>
                Browse recipes
              </Link>
            </EmptyState>
          ) : (
            <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-4">
              {recipes.map((recipe) => (
                <li key={recipe.id}>
                  <Link
                    to={`/recipes/${recipe.id}`}
                    className="group block rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-caramel"
                  >
                    <div className="aspect-[2/3] overflow-hidden rounded-2xl bg-taupe/20">
                      {recipe.thumbnail_url && (
                        <img
                          src={recipe.thumbnail_url}
                          alt=""
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                        />
                      )}
                    </div>
                    <h3 className="mt-3 text-sm leading-tight font-semibold transition-colors group-hover:text-caramel">
                      {recipe.title}
                    </h3>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {activeTab === "meal_plans" && (
        <section className="reveal mt-10 space-y-6">
          <SectionHeader
            title="Meal plans"
            text="Weekly schedules tailored to your nutrition targets."
          >
            {isPremium && (
              <Link to="/meal-plans" className={PRIMARY_LINK}>
                Create plan
              </Link>
            )}
          </SectionHeader>

          {!isPremium ? (
            <EmptyState
              title="Meal plans are a premium feature"
              text="Upgrade to generate weekly plans built around your goals."
            >
              <Button
                variant="primary"
                onClick={() => openPremiumModal({ featureName: "Meal plans" })}
              >
                Upgrade
              </Button>
            </EmptyState>
          ) : !plans.data ? (
            <LoadState error={plans.error} retry={plans.retry} />
          ) : plans.data.length === 0 ? (
            <EmptyState
              title="No meal plans yet"
              text="Create your first plan to see it here."
            >
              <Link to="/meal-plans" className={PRIMARY_LINK}>
                Create plan
              </Link>
            </EmptyState>
          ) : (
            <ul className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {plans.data.map((plan) => (
                <li key={plan.id} className="card space-y-5">
                  <div>
                    {plan.is_active && <span className="eyebrow">Active</span>}
                    <h3 className="mt-2 font-display text-xl font-bold">
                      {plan.name || `${humanize(plan.goal_type)} plan`}
                    </h3>
                    <p className="mt-1 text-xs text-subtle">
                      {formatDate(plan.week_start)} to {formatDate(plan.week_end)}
                      {plan.calorie_target
                        ? ` · ${plan.calorie_target} kcal a day`
                        : ""}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <Link to="/meal-plans" className={`${QUIET_LINK} flex-1`}>
                      View schedule
                    </Link>
                    <Link to="/shopping-list" className={`${PRIMARY_LINK} flex-1`}>
                      Shopping list
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {activeTab === "billing" && (
        <section className="reveal mx-auto mt-10 max-w-3xl space-y-6">
          <SectionHeader
            title="Billing & membership"
            text="Manage your plan, payment method and invoices."
          />

          {!sub.data && !noSubscription ? (
            <LoadState error={sub.error} retry={sub.retry} />
          ) : (
            <div className="card space-y-5">
              <div>
                <h3 className="font-display text-xl font-bold">
                  {sub.data ? `${humanize(sub.data.plan)} membership` : "Free plan"}
                </h3>
                {sub.data && (
                  <p className="mt-1 text-sm text-muted">
                    Status: {humanize(sub.data.status)}
                    {sub.data.current_period_end &&
                      ` · Current period ends ${formatDate(sub.data.current_period_end)}`}
                  </p>
                )}
              </div>
              <div className="flex flex-wrap gap-3">
                <Link to="/premium" className={PRIMARY_LINK}>
                  {sub.data ? "Change plan" : "See plans"}
                </Link>
                {sub.data && (
                  <Button
                    variant="outline"
                    onClick={openPortal}
                    disabled={openingPortal}
                  >
                    {openingPortal ? "Opening…" : "Manage or cancel"}
                  </Button>
                )}
              </div>
              {portalError && (
                <p role="alert" className="text-sm text-red-600 dark:text-red-400">
                  {portalError}
                </p>
              )}
            </div>
          )}
        </section>
      )}

      {activeTab === "settings" && (
        <section className="reveal mx-auto mt-10 max-w-3xl space-y-6">
          <SectionHeader
            title="Account settings"
            text="Update your personal details and login security."
          />

          <form
            key={`${profile.name}|${profile.avatar_url}`}
            onSubmit={handleSaveProfile}
            className="card space-y-4"
          >
            <label className="block">
              <span className={LABEL}>Full name</span>
              <input
                name="name"
                className="field"
                defaultValue={profile.name}
                required
                minLength={2}
                maxLength={100}
                autoComplete="name"
              />
            </label>
            <label className="block">
              <span className={LABEL}>Profile photo URL</span>
              <input
                name="avatar_url"
                type="url"
                className="field"
                defaultValue={profile.avatar_url ?? ""}
                placeholder="https://"
              />
            </label>
            <label className="block">
              <span className={LABEL}>Email address (cannot be changed)</span>
              <input
                type="email"
                className="field text-muted"
                value={user.email}
                readOnly
              />
            </label>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Button type="submit" variant="primary" disabled={saving}>
                {saving ? "Saving…" : "Save changes"}
              </Button>
              <p
                role="status"
                className={`text-sm ${
                  formStatus.error
                    ? "text-red-600 dark:text-red-400"
                    : "text-green-700 dark:text-green-400"
                }`}
              >
                {formStatus.error ?? formStatus.ok}
              </p>
            </div>
          </form>

          <div className="card flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h3 className="font-display text-lg font-bold">Password</h3>
              <p className="mt-1 text-sm text-muted">
                We'll email you a link to set a new one.
              </p>
            </div>
            <Link to="/forgot-password" className={QUIET_LINK}>
              Reset password
            </Link>
          </div>
        </section>
      )}
    </main>
  );
}
