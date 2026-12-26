import {
  Bookmark, Calendar, ClipboardList, Clock, CreditCard, Diamond, Heart, Layers,
  Play, Plus, Settings, Trash2, Video, X,
} from "lucide-react";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useAuth } from "../auth/useAuth";
import type { AuthUser } from "../auth/types";
import { Button } from "../components/ui";
import { CollectionCard } from "../components/CollectionCard";
import type { SofiaVideo } from "../data/sofiaVideosData";
import { getSavedCollectionIds, subscribeToSavedCollections } from "../lib/savedCollectionsStorage";
import { getSavedVideos, subscribeToSavedVideos, toggleSaveVideo } from "../lib/savedVideosStorage";
import { MOCK_COLLECTIONS } from "./collections/mockData";
import { ShoppingListPage } from "./ShoppingListPage";
import { usePremiumModal } from "../context/PremiumModalContext";
import { ApiError, apiDelete, apiGet, apiPut } from "../lib/api";

type ProfileTab =
  | "recipes"
  | "saved_collections"
  | "saved_videos"
  | "shopping_list"
  | "meal_plans"
  | "billing"
  | "settings";

const NOTIFICATION_KEY = "caramel_notification_settings";
const NOTIFICATIONS = {
  weeklyDigest: "Weekly recipe digest",
  sofiaMasterclasses: "Sofia's masterclasses",
  productUpdates: "Product updates",
  savedItemAlerts: "Saved item alerts",
};

function readNotifications(): Record<string, boolean> {
  const defaults = { weeklyDigest: true, sofiaMasterclasses: true, productUpdates: false, savedItemAlerts: true };
  try {
    return { ...defaults, ...JSON.parse(localStorage.getItem(NOTIFICATION_KEY) ?? "{}") };
  } catch {
    return defaults;
  }
}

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

interface BackendSavedCollection {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  cover_image_url: string | null;
  is_public: boolean;
  is_curated: boolean;
  is_premium: boolean;
  is_seasonal: boolean;
  season_name?: string;
  save_count: number;
  is_saved?: boolean;
  total_items?: number;
}

interface BackendSavedVideo {
  id: string;
  title: string;
  description: string | null;
  category: string;
  thumbnail_url: string | null;
  video_embed_url?: string | null;
  youtube_video_id?: string | null;
  duration_secs?: number | null;
  view_count?: number;
  is_premium?: boolean;
  created_at?: string;
}

function Profile({ user }: { user: AuthUser }) {
  const { refreshUser } = useAuth();
  const { isPremium, openPremiumModal } = usePremiumModal();
  // The tab lives in the URL so /shopping-list and /cart can link straight to it.
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = (searchParams.get("tab") ?? "recipes") as ProfileTab;
  const setActiveTab = (tab: ProfileTab) => setSearchParams({ tab }, { replace: true });

  const apiSavedCols = useLoad<BackendSavedCollection[]>("/me/collections/saved?limit=50");
  const apiSavedVids = useLoad<BackendSavedVideo[]>("/me/videos/saved?limit=50");

  const [savedCollectionIds, setSavedCollectionIds] = useState(getSavedCollectionIds);
  useEffect(() => subscribeToSavedCollections(() => setSavedCollectionIds(getSavedCollectionIds())), []);
  const localSavedCollections = MOCK_COLLECTIONS.filter((c) => savedCollectionIds.includes(c.id));
  const savedCollections = [
    ...(apiSavedCols.data ?? []).map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      description: c.description ?? "",
      cover_image_url: c.cover_image_url ?? "/hero.jpg",
      is_public: c.is_public,
      is_curated: c.is_curated,
      is_premium: c.is_premium,
      is_seasonal: c.is_seasonal,
      season_name: c.season_name,
      save_count: c.save_count,
      is_saved: true,
      total_items: c.total_items,
    })),
    ...localSavedCollections,
  ];

  const [savedVideosLocal, setSavedVideosLocal] = useState<SofiaVideo[]>(getSavedVideos);
  const [activeVideoModal, setActiveVideoModal] = useState<SofiaVideo | null>(null);
  useEffect(() => subscribeToSavedVideos(() => setSavedVideosLocal(getSavedVideos())), []);
  const savedVideos: SofiaVideo[] = [
    ...(apiSavedVids.data ?? []).map((v) => ({
      id: v.id,
      title: v.title,
      description: v.description ?? "",
      category: v.category.replace(/_/g, " "),
      youtubeId: v.youtube_video_id ?? "",
      thumbnailUrl: v.thumbnail_url ?? "/hero.jpg",
      duration: v.duration_secs ? `${Math.max(1, Math.round(v.duration_secs / 60))} min` : "Video",
      channelName: "Chef Sofia",
      channelAvatar: "https://images.unsplash.com/photo-1577219491135-ce391730fb2c?auto=format&fit=crop&q=80&w=200",
      views: `${v.view_count ?? 0} views`,
      uploadedAt: v.created_at ? formatDate(v.created_at) : "Recently",
      level: (v.is_premium ? "Advanced" : "Beginner") as SofiaVideo["level"],
      tags: [],
    })),
    ...savedVideosLocal,
  ];
  const handleRemoveSavedVideo = async (videoId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (/^[0-9a-f-]{36}$/i.test(videoId)) {
      await apiDelete(`/videos/${videoId}/save`).catch(() => {});
      apiSavedVids.retry();
    } else {
      toggleSaveVideo(videoId);
    }
    setActiveVideoModal(null);
  };

  const [notifications, setNotifications] = useState(readNotifications);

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
      await refreshUser().catch(() => {});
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
    { id: "saved_collections", label: "Collections", Icon: Bookmark, count: savedCollections.length },
    { id: "saved_videos", label: "Videos", Icon: Video, count: savedVideos.length },
    { id: "shopping_list", label: "Shopping list", Icon: ClipboardList },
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
        className="mt-6 grid grid-cols-2 gap-1 rounded-3xl bg-surface p-1 sm:flex sm:w-fit sm:max-w-full sm:flex-wrap sm:rounded-3xl"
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
            <Link to="/recipes" className={QUIET_LINK}>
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
              <Link to="/recipes" className={PRIMARY_LINK}>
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

        {/* Tab 2: Saved Collections */}
        {activeTab === "saved_collections" && (
          <div className="mt-8 space-y-6 animate-fade-in">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-serif text-xl sm:text-2xl font-bold text-ink dark:text-parchment">
                  Saved Collections
                </h2>
                <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
                  Curated recipe bundles, video courses, and seasonal guides you've bookmarked.
                </p>
              </div>

              <Link to="/collections">
                <Button variant="outline" size="sm" icon={<Plus size={14} />}>
                  Explore Collections
                </Button>
              </Link>
            </div>

            {savedCollections.length === 0 ? (
              <div className="bg-white dark:bg-[#1d120a] rounded-3xl p-12 text-center border border-taupe/10 dark:border-stone-850 space-y-4">
                <Layers
                  size={40}
                  className="mx-auto text-gray-300 dark:text-stone-700"
                />
                <h3 className="font-serif text-lg font-bold">
                  No saved collections yet
                </h3>
                <p className="text-xs text-gray-500 max-w-sm mx-auto">
                  Browse our hand-picked recipe collections and bookmark your favorites.
                </p>
                <Link to="/collections">
                  <Button variant="primary" size="md">
                    Browse Collections
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                {savedCollections.map((collection) => (
                  <CollectionCard key={collection.id} collection={collection} />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 3: Saved Videos */}
        {activeTab === "saved_videos" && (
          <div className="mt-8 space-y-6 animate-fade-in">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-serif text-xl sm:text-2xl font-bold text-ink dark:text-parchment">
                  Saved Masterclass Videos
                </h2>
                <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
                  Quick access to all your bookmarked cooking tutorials with Chef Sofia.
                </p>
              </div>

              <Link to="/learn">
                <Button variant="outline" size="sm" icon={<Plus size={14} />}>
                  Explore Sofia's Tutorials
                </Button>
              </Link>
            </div>

            {savedVideos.length === 0 ? (
              <div className="bg-white dark:bg-[#1d120a] rounded-3xl p-12 text-center border border-taupe/10 dark:border-stone-850 space-y-4">
                <Video
                  size={40}
                  className="mx-auto text-gray-300 dark:text-stone-700"
                />
                <h3 className="font-serif text-lg font-bold">
                  No saved videos yet
                </h3>
                <p className="text-xs text-gray-500 max-w-sm mx-auto">
                  Learn essential culinary skills with Chef Sofia and bookmark your favorite masterclass lessons.
                </p>
                <Link to="/learn">
                  <Button variant="primary" size="md">
                    Watch Masterclasses
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                {savedVideos.map((video) => (
                  <div
                    key={video.id}
                    onClick={() => setActiveVideoModal(video)}
                    className="group bg-white dark:bg-[#1c120c] rounded-3xl overflow-hidden border border-taupe/10 dark:border-stone-850 hover:border-caramel/40 shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col cursor-pointer relative"
                  >
                    {/* Remove button overlay */}
                    <button
                      onClick={(e) => handleRemoveSavedVideo(video.id, e)}
                      title="Remove from saved videos"
                      className="absolute top-2.5 right-2.5 z-20 p-2 rounded-full bg-black/60 hover:bg-red-600 text-white shadow-md transition-colors cursor-pointer"
                    >
                      <Trash2 size={13} />
                    </button>

                    <div className="relative aspect-video w-full overflow-hidden bg-black/10">
                      <img
                        src={video.thumbnailUrl}
                        alt={video.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-black/30 group-hover:bg-black/50 transition-colors flex items-center justify-center">
                        <div className="w-10 h-10 rounded-full bg-caramel/90 text-white flex items-center justify-center shadow-lg transform group-hover:scale-110 transition-transform">
                          <Play size={18} className="ml-0.5 fill-white" />
                        </div>
                      </div>
                      <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-black/80 text-white text-[10px] font-medium flex items-center gap-1">
                        <Clock size={10} />
                        <span>{video.duration}</span>
                      </div>
                    </div>

                    <div className="p-4 flex-1 flex flex-col justify-between space-y-2">
                      <div>
                        <span className="text-[10px] font-bold text-caramel dark:text-amber-400 uppercase tracking-wider">
                          {video.category}
                        </span>
                        <h3 className="font-serif text-xs sm:text-sm font-bold text-ink dark:text-parchment line-clamp-2 leading-snug group-hover:text-caramel transition-colors mt-0.5">
                          {video.title}
                        </h3>
                      </div>
                      <div className="text-[11px] text-gray-400 dark:text-stone-500 flex items-center justify-between pt-2 border-t border-taupe/10 dark:border-stone-850">
                        <span>{video.views}</span>
                        <span>{video.level}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

      {activeTab === "shopping_list" && (
        <div className="mt-6">
          <ShoppingListPage />
        </div>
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

          {/* shortcut: stored in this browser only, move to the API once it has notification settings */}
          <fieldset className="card space-y-3">
            <legend className="sr-only">Notifications</legend>
            <h3 className="font-display text-lg font-bold">Notifications</h3>
            {Object.entries(NOTIFICATIONS).map(([key, label]) => (
              <label key={key} className="flex items-center justify-between gap-4 text-sm">
                {label}
                <input
                  type="checkbox"
                  className="accent-caramel"
                  checked={notifications[key]}
                  onChange={(e) => {
                    const next = { ...notifications, [key]: e.target.checked };
                    setNotifications(next);
                    localStorage.setItem(NOTIFICATION_KEY, JSON.stringify(next));
                  }}
                />
              </label>
            ))}
          </fieldset>
        </section>
      )}
      {/* Embedded YouTube Player Modal for Saved Videos */}
      {activeVideoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-[#1c120c] rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-y-auto border border-taupe/20 dark:border-stone-800 shadow-2xl relative flex flex-col">
            <div className="p-4 sm:p-5 flex items-center justify-between border-b border-taupe/10 dark:border-stone-850 sticky top-0 bg-white/95 dark:bg-[#1c120c]/95 backdrop-blur-md z-10">
              <div className="flex items-center gap-3">
                <img
                  src={activeVideoModal.channelAvatar}
                  alt={activeVideoModal.channelName}
                  className="w-8 h-8 rounded-full object-cover ring-2 ring-caramel/30"
                />
                <div>
                  <h3 className="font-bold text-sm sm:text-base text-ink dark:text-parchment line-clamp-1">
                    {activeVideoModal.title}
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-stone-400">
                    {activeVideoModal.channelName} • {activeVideoModal.category}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={(e) => handleRemoveSavedVideo(activeVideoModal.id, e)}
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-red-600/10 text-red-600 dark:text-red-400 hover:bg-red-600 hover:text-white transition-colors cursor-pointer"
                >
                  Remove Saved
                </button>
                <button
                  onClick={() => setActiveVideoModal(null)}
                  className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-stone-800 text-gray-500 dark:text-stone-400 transition-colors cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            <div className="relative aspect-video w-full bg-black">
              <iframe
                src={`https://www.youtube.com/embed/${activeVideoModal.youtubeId}?autoplay=1`}
                title={activeVideoModal.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="w-full h-full border-0"
              />
            </div>

            <div className="p-6 space-y-4">
              <h2 className="font-serif text-lg font-bold text-ink dark:text-parchment">
                {activeVideoModal.title}
              </h2>
              <p className="text-sm text-gray-700 dark:text-stone-300 leading-relaxed">
                {activeVideoModal.description}
              </p>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
