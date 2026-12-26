import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { RefreshCw, ShoppingBasket, Sparkles, Trash2 } from "lucide-react";
import { useAuth } from "../auth/useAuth";
import { Button } from "../components/ui";
import { usePremiumModal } from "../context/PremiumModalContext";
import { ApiError, apiDelete, apiGet, apiPost, apiRequest } from "../lib/api";

interface Meal {
  slot: string;
  recipe_id: string | null;
  servings?: number;
  recipe_title?: string;
  calories?: number | null;
}

interface Day {
  date_offset: number;
  meals: Meal[];
  estimated_calories?: number;
}

interface Plan {
  id: string;
  name: string;
  week_start: string;
  calorie_target: number;
  macro_split: { protein_pct?: number; carbs_pct?: number; fat_pct?: number };
  days: Day[];
}

interface ShoppingList {
  items: { name: string; quantity: number; unit: string; category: string }[];
  share_token: string;
}

interface Recipe {
  title: string;
  calories?: number;
}

const GOALS = [
  { value: "balanced", label: "Balanced" },
  { value: "weight_loss", label: "Weight loss" },
  { value: "weight_gain", label: "Weight gain" },
  { value: "gym_muscle", label: "Gym and muscle" },
  { value: "keto", label: "Keto" },
];

const MACROS = [
  { key: "protein_pct", label: "Protein", kcalPerGram: 4 },
  { key: "carbs_pct", label: "Carbs", kcalPerGram: 4 },
  { key: "fat_pct", label: "Fat", kcalPerGram: 9 },
] as const;

const PREMIUM = {
  featureName: "Meal plans",
  featureDescription:
    "Weekly meal plans with calorie targets, meal swaps and shopping lists are a Premium feature.",
};

function dayLabel(weekStart: string, offset: number) {
  const date = new Date(`${weekStart}T00:00:00`);
  date.setDate(date.getDate() + offset);
  return {
    weekday: date.toLocaleDateString(undefined, { weekday: "short" }),
    date: date.getDate(),
    full: date.toLocaleDateString(undefined, {
      weekday: "long",
      month: "long",
      day: "numeric",
    }),
  };
}

export function MealPlansPage() {
  const { user } = useAuth();
  const { isPremium, openPremiumModal } = usePremiumModal();
  const [locked, setLocked] = useState(false);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [goal, setGoal] = useState(
    GOALS.some((g) => g.value === user?.goal_type) ? user!.goal_type! : "balanced",
  );
  const [dayIndex, setDayIndex] = useState(0);
  const [shopping, setShopping] = useState<ShoppingList | null>(null);
  // null = lookup failed
  const [recipes, setRecipes] = useState<Record<string, Recipe | null>>({});
  const requested = useRef(new Set<string>());

  useEffect(() => {
    if (!isPremium) return;
    let ignore = false;
    apiGet<{ data: Plan }>("/meal-plans/active")
      .then(({ data }) => {
        if (!ignore) setPlan(data);
      })
      .catch((e) => {
        if (ignore || (e instanceof ApiError && e.status === 404)) return;
        if (e instanceof ApiError && e.status === 402) setLocked(true);
        else setLoadError("We couldn't load your meal plan.");
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [isPremium, attempt]);

  // Plans only carry recipe ids, so titles are looked up once each (with auth so premium recipes resolve).
  useEffect(() => {
    for (const meal of plan?.days.flatMap((d) => d.meals) ?? []) {
      const id = meal.recipe_id;
      if (!id || requested.current.has(id)) continue;
      requested.current.add(id);
      apiGet<{ data: Recipe }>(`/recipes/${encodeURIComponent(id)}`)
        .then(({ data }) => setRecipes((r) => ({ ...r, [id]: data })))
        .catch(() =>
          setRecipes((r) => ({
            ...r,
            [id]: meal.recipe_title
              ? { title: meal.recipe_title, calories: meal.calories ?? undefined }
              : null,
          })),
        );
    }
  }, [plan]);

  async function run(key: string, fallback: string, action: () => Promise<void>) {
    setBusy(key);
    setError("");
    try {
      await action();
    } catch (e) {
      if (e instanceof ApiError && e.status === 402) openPremiumModal(PREMIUM);
      else if (e instanceof ApiError && e.code === "no_alternatives")
        setError("There is no other recipe to swap in right now.");
      else setError(e instanceof ApiError ? e.message : fallback);
    } finally {
      setBusy("");
    }
  }

  function showPlan(next: Plan | null) {
    setPlan(next);
    setShopping(null);
  }

  function generate(event: FormEvent) {
    event.preventDefault();
    if (plan && !window.confirm("Replace your active plan with a new one?")) return;
    run("generate", "We couldn't generate a plan. Try again.", async () => {
      const { data } = await apiPost<{ data: Plan }>("/meal-plans/generate", {
        goal_type: goal,
      });
      showPlan(data);
      setDayIndex(0);
    });
  }

  function swap(dayOffset: number, slot: string) {
    run(`swap-${slot}`, "We couldn't swap that meal. Try again.", async () => {
      const { data } = await apiRequest<{ data: Plan }>(
        `/meal-plans/${plan!.id}/swap`,
        // the controller parses day_offset from a string
        { method: "PATCH", body: { day_offset: String(dayOffset), slot } },
      );
      showPlan(data);
    });
  }

  function loadShopping() {
    // Each call creates a saved list server side, so only fetch on request.
    run("shopping", "We couldn't build the shopping list. Try again.", async () => {
      const { data } = await apiGet<{ data: ShoppingList }>(
        `/meal-plans/${plan!.id}/shopping`,
      );
      setShopping(data);
    });
  }

  function remove() {
    if (!window.confirm(`Delete "${plan!.name}"? This cannot be undone.`)) return;
    run("delete", "We couldn't delete the plan. Try again.", async () => {
      await apiDelete(`/meal-plans/${plan!.id}`);
      showPlan(null);
    });
  }

  const day = plan?.days[dayIndex] ?? plan?.days[0];
  const upgrade = !isPremium || locked;

  const generateForm = (
    <form onSubmit={generate} className="flex flex-col gap-3">
      <label className="text-xs font-semibold text-muted">
        Goal
        <select
          className="field mt-2"
          value={goal}
          onChange={(e) => setGoal(e.target.value)}
        >
          {GOALS.map((g) => (
            <option key={g.value} value={g.value}>
              {g.label}
            </option>
          ))}
        </select>
      </label>
      <Button
        type="submit"
        variant="primary"
        disabled={!!busy}
        icon={<Sparkles size={14} />}
        className="py-3"
      >
        {busy === "generate" ? "Generating…" : "Generate 7-day plan"}
      </Button>
    </form>
  );

  return (
    <main className="page">
      <header className="max-w-2xl">
        <span className="eyebrow">Premium</span>
        <h1 className="page-title">Meal plans</h1>
        <p className="mt-4 text-sm text-muted md:text-base">
          A week of meals built around your goal, with targets and a shopping list.
        </p>
      </header>

      <p role="alert" className="mt-6 text-sm text-red-600 empty:hidden dark:text-red-400">
        {error}
      </p>

      <div className="mt-10">
        {upgrade ? (
          <section className="card max-w-xl">
            <h2 className="font-display text-2xl font-bold text-ink">Unlock meal plans</h2>
            <p className="mt-2 mb-6 text-sm text-muted">{PREMIUM.featureDescription}</p>
            <Button variant="primary" onClick={() => openPremiumModal(PREMIUM)}>
              Upgrade to Premium
            </Button>
          </section>
        ) : loading ? (
          <p role="status" className="card animate-pulse text-sm text-muted motion-reduce:animate-none">
            Loading your plan…
          </p>
        ) : loadError ? (
          <section className="card max-w-xl">
            <p role="alert" className="mb-6 text-sm text-red-600 dark:text-red-400">
              {loadError}
            </p>
            <Button
              onClick={() => {
                setLoadError("");
                setLoading(true);
                setAttempt((n) => n + 1);
              }}
            >
              Try again
            </Button>
          </section>
        ) : !plan || !day ? (
          <section className="card max-w-xl">
            <h2 className="font-display text-2xl font-bold text-ink">No active plan</h2>
            <p className="mt-2 mb-6 text-sm text-muted">
              Pick a goal and we'll plan your next seven days.
            </p>
            {generateForm}
          </section>
        ) : (
          <div className="grid gap-6 lg:grid-cols-3 lg:items-start">
            <section className="card reveal min-w-0 lg:col-span-2" aria-labelledby="plan-name">
              <h2 id="plan-name" className="font-display text-2xl font-bold text-ink">
                {plan.name}
              </h2>

              <div role="group" aria-label="Day" className="mt-6 grid grid-cols-7 gap-1 sm:gap-2">
                {plan.days.map((d, i) => {
                  const label = dayLabel(plan.week_start, d.date_offset);
                  return (
                    <button
                      key={d.date_offset}
                      type="button"
                      aria-pressed={d === day}
                      aria-label={label.full}
                      onClick={() => setDayIndex(i)}
                      className={`cursor-pointer rounded-2xl py-2 text-center transition-colors focus-visible:outline-2 focus-visible:outline-caramel ${
                        d === day ? "bg-caramel text-white" : "bg-surface text-muted hover:text-ink"
                      }`}
                    >
                      <span className="block text-[10px] uppercase">{label.weekday}</span>
                      <span className="block text-sm font-bold">{label.date}</span>
                    </button>
                  );
                })}
              </div>

              <ul className="mt-6 space-y-3">
                {day.meals.map((meal, i) => {
                  const recipe = meal.recipe_id ? recipes[meal.recipe_id] : null;
                  const title = recipe?.title ?? meal.recipe_title;
                  const calories = recipe?.calories ?? meal.calories;
                  return (
                    <li
                      key={`${meal.slot}-${i}`}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-surface p-4"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-caramel">
                          {meal.slot}
                        </p>
                        {title ? (
                          <Link
                            to={`/recipes/${meal.recipe_id}`}
                            className="mt-1 block font-semibold text-ink hover:text-caramel"
                          >
                            {title}
                          </Link>
                        ) : (
                          <p className="mt-1 font-semibold text-muted">
                            {recipe === null ? "Recipe unavailable" : "Loading recipe…"}
                          </p>
                        )}
                        <p className="mt-1 text-xs text-subtle">
                          {meal.servings ?? 1} serving{(meal.servings ?? 1) === 1 ? "" : "s"}
                          {calories ? `, ${calories} kcal` : ""}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        disabled={!!busy}
                        onClick={() => swap(day.date_offset, meal.slot)}
                        icon={<RefreshCw size={12} />}
                        aria-label={`Swap ${meal.slot}`}
                      >
                        {busy === `swap-${meal.slot}` ? "Swapping…" : "Swap"}
                      </Button>
                    </li>
                  );
                })}
              </ul>
            </section>

            <div className="min-w-0 space-y-6">
              <section className="card reveal" aria-labelledby="macros">
                <h2 id="macros" className="font-display text-xl font-bold text-ink">
                  Daily macros
                </h2>
                <p className="mt-4 text-3xl font-extrabold tracking-tight text-ink">
                  {day.estimated_calories ?? "–"}
                  <span className="ml-2 text-xs font-semibold text-subtle">
                    of {plan.calorie_target} kcal, estimated
                  </span>
                </p>
                <p className="mt-6 text-xs font-semibold text-muted">Daily targets</p>
                <dl className="mt-3 space-y-4">
                  {MACROS.map((m) => {
                    const pct = plan.macro_split[m.key] ?? 0;
                    return (
                      <div key={m.key}>
                        <div className="flex justify-between text-sm">
                          <dt className="text-muted">{m.label}</dt>
                          <dd className="font-semibold text-ink">
                            {Math.round((plan.calorie_target * pct) / 100 / m.kcalPerGram)} g ({pct}%)
                          </dd>
                        </div>
                        <div aria-hidden className="mt-1.5 h-1.5 rounded-full bg-surface">
                          <div className="h-full rounded-full bg-caramel" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </dl>
              </section>

              <section className="card reveal" aria-labelledby="shopping">
                <h2 id="shopping" className="font-display text-xl font-bold text-ink">
                  Shopping list
                </h2>
                {!shopping ? (
                  <Button
                    fullWidth
                    className="mt-4"
                    disabled={!!busy}
                    onClick={loadShopping}
                    icon={<ShoppingBasket size={14} />}
                  >
                    {busy === "shopping" ? "Building…" : "Build shopping list"}
                  </Button>
                ) : shopping.items.length === 0 ? (
                  <p className="mt-4 text-sm text-muted">No ingredients found for this plan.</p>
                ) : (
                  <>
                    <ul className="mt-4 max-h-80 space-y-2 overflow-y-auto pr-1" tabIndex={0} aria-label="Ingredients">
                      {shopping.items.map((item) => (
                        <li key={`${item.name}-${item.unit}`} className="flex justify-between gap-3 text-sm">
                          <span className="min-w-0 break-words text-ink">{item.name}</span>
                          <span className="shrink-0 text-muted">
                            {item.quantity} {item.unit}
                          </span>
                        </li>
                      ))}
                    </ul>
                    <Link
                      to={`/shopping/shared/${shopping.share_token}`}
                      className="mt-4 inline-block text-xs font-semibold text-caramel hover:underline"
                    >
                      Open shareable list
                    </Link>
                  </>
                )}
              </section>

              <section className="card reveal" aria-labelledby="new-plan">
                <h2 id="new-plan" className="mb-4 font-display text-xl font-bold text-ink">
                  New plan
                </h2>
                {generateForm}
                <Button
                  variant="ghost"
                  fullWidth
                  className="mt-3"
                  disabled={!!busy}
                  onClick={remove}
                  icon={<Trash2 size={14} />}
                >
                  {busy === "delete" ? "Deleting…" : "Delete current plan"}
                </Button>
              </section>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
