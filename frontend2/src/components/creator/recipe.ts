export interface Ingredient {
  name: string;
  quantity: string | number;
  unit?: string;
}

export interface Step {
  order: number;
  instruction: string;
}

export interface Recipe {
  id: string;
  title: string;
  status: "draft" | "scheduled" | "live" | "archived";
  description?: string | null;
  primary_method?: string | null;
  course?: string | null;
  meal?: string | null;
  difficulty?: string | null;
  prep_time_mins?: number | null;
  cook_time_mins?: number | null;
  serving_size?: number | null;
  calories?: number | null;
  taste_tags?: string[] | null;
  dietary_flags?: string[] | null;
  allergens?: string[] | null;
  dish_categories?: string[] | null;
  video_url?: string | null;
  thumbnail_url?: string | null;
  ingredients?: Ingredient[];
  steps?: Step[];
}

const text = (v: unknown) => (v == null ? "" : String(v));

export function toForm(r?: Recipe) {
  return {
    title: text(r?.title),
    description: text(r?.description),
    primary_method: text(r?.primary_method),
    course: text(r?.course),
    meal: text(r?.meal),
    difficulty: r?.difficulty ?? "beginner",
    prep_time_mins: text(r?.prep_time_mins ?? 0),
    cook_time_mins: text(r?.cook_time_mins ?? 0),
    serving_size: text(r?.serving_size ?? 2),
    calories: text(r?.calories),
    taste_tags: r?.taste_tags ?? [],
    dietary_flags: r?.dietary_flags ?? [],
    allergens: (r?.allergens ?? []).join(", "),
    dish_categories: (r?.dish_categories ?? []).join(", "),
    video_url: text(r?.video_url),
    thumbnail_url: text(r?.thumbnail_url),
    ingredients: r?.ingredients?.length ? r.ingredients : [{ name: "", quantity: "", unit: "" }],
    steps: r?.steps?.length ? r.steps : [{ order: 1, instruction: "" }],
  };
}

export type RecipeForm = ReturnType<typeof toForm>;

const list = (v: string) => v.split(",").map((s) => s.trim()).filter(Boolean);
const num = (v: string) => (v === "" ? null : Number(v));

function toBody(f: RecipeForm) {
  return {
    ...f,
    title: f.title.trim(),
    primary_method: f.primary_method || null,
    course: f.course || null,
    meal: f.meal || null,
    prep_time_mins: num(f.prep_time_mins) ?? 0,
    cook_time_mins: num(f.cook_time_mins) ?? 0,
    serving_size: num(f.serving_size),
    calories: num(f.calories),
    allergens: list(f.allergens),
    dish_categories: list(f.dish_categories),
    video_url: f.video_url.trim() || null,
    thumbnail_url: f.thumbnail_url.trim() || null,
    steps: f.steps.map((s, i) => ({ ...s, order: i + 1 })),
  };
}

/** Create: every filled field. Edit: only changed fields, so data the form never loaded survives. */
export function toPayload(form: RecipeForm, initial?: RecipeForm) {
  const before: Record<string, unknown> | undefined = initial && toBody(initial);
  return Object.fromEntries(
    Object.entries(toBody(form)).filter(([key, value]) =>
      before ? JSON.stringify(value) !== JSON.stringify(before[key]) : value !== null,
    ),
  );
}

export const errorText = (e: unknown) =>
  e instanceof Error && e.name === "ApiError"
    ? e.message
    : "Could not reach the server. Check your connection and try again.";
