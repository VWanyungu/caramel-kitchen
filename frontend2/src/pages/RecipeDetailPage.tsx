import {
  Bookmark,
  CalendarPlus,
  Camera,
  Clock,
  Lightbulb,
  ShoppingCart,
  Users,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";

import { Button } from "../components/ui";
import { PLACEHOLDER_RECIPES } from "../features/browse/placeholderRecipes";
import { RecipeCard } from "../components/RecipeCard";
import { StepImageCarousel } from "../components/StepImageCarousel";
import { AllergenAlert } from "../components/AllergenAlert";
import { RecipeComments } from "../components/RecipeComments";
import { RecipeRatingModule } from "../components/RecipeRatingModule";
import { apiGet, apiPost, ApiError } from "../lib/api";
import { tokenStorage } from "../lib/tokenStorage";
import { usePremiumModal } from "../context/PremiumModalContext";
import type { RecipeCard as RecipeCardData } from "../features/browse/types";

interface RecipeIngredient {
  name: string;
  quantity?: string | number;
  unit?: string;
}

interface RecipeStep {
  order?: number;
  instruction: string;
  tips?: string[];
  images?: Array<{ src: string; alt?: string }>;
}

interface RecipeDetailData extends Omit<RecipeCardData, "ingredients" | "steps"> {
  description?: string | null;
  courses?: string[];
  meals?: string[];
  allergens?: string[];
  allergy_alerts?: string[];
  macros?: {
    protein_g?: number;
    carbs_g?: number;
    fat_g?: number;
    fibre_g?: number;
  };
  video_url?: string | null;
  video_embed_url?: string | null;
  ingredients?: RecipeIngredient[];
  steps?: RecipeStep[];
}

export function RecipeDetailPage() {
  const { id = "" } = useParams<{ id: string }>();
  const [attempt, setAttempt] = useState(0);
  // Keyed so all per-recipe state resets on navigation and retry.
  return (
    <RecipeDetail
      key={`${id}:${attempt}`}
      id={id}
      onRetry={() => setAttempt((n) => n + 1)}
    />
  );
}

function RecipeDetail({ id, onRetry }: { id: string; onRetry: () => void }) {
  const { openPremiumModal, isPremium } = usePremiumModal();
  const [recipe, setRecipe] = useState<RecipeDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [premiumRequired, setPremiumRequired] = useState(false);
  const [isSample, setIsSample] = useState(false);
  // null = loading, "error" = request failed
  const [related, setRelated] = useState<RecipeCardData[] | "error" | null>(
    null,
  );

  const [isSaved, setIsSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [isInMealPlan, setIsInMealPlan] = useState(false);
  const [isShoppingListSaved, setIsShoppingListSaved] = useState(false);
  const [shoppingShareToken, setShoppingShareToken] = useState<string | null>(
    null,
  );
  const [shoppingSaving, setShoppingSaving] = useState(false);

  // Default checked state for ingredients
  const [checkedIngredients, setCheckedIngredients] = useState<
    Record<number, boolean>
  >({});

  const toggleIngredient = (index: number) => {
    setCheckedIngredients((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  };

  // The API has no unsave endpoint, so un-saving is local (same as RecipeCard).
  const toggleSave = async () => {
    if (saving) return;
    setSaveError("");
    if (isSaved) {
      setIsSaved(false);
      return;
    }
    setIsSaved(true);
    setSaving(true);
    try {
      await apiPost(`/recipes/${id}/save`);
    } catch (e) {
      setIsSaved(false);
      setSaveError(
        e instanceof ApiError && e.status === 401
          ? "Sign in to save recipes."
          : "Could not save this recipe. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  };

  const toggleMealPlan = () => {
    if (!isPremium) {
      openPremiumModal({
        featureName: "Meal Plans",
        featureDescription:
          "Meal planning is available to Caramel Silver & Bronze plan members.",
      });
      return;
    }
    setIsInMealPlan((prev) => !prev);
  };

  const handleAddToShoppingList = async () => {
    if (!recipe || shoppingSaving) return;
    if (isShoppingListSaved) {
      setIsShoppingListSaved(false);
      setShoppingShareToken(null);
      return;
    }

    const items = (recipe.ingredients ?? []).map((ing) => ({
      name: ing.name,
      quantity: Number(ing.quantity) || 1,
      unit: ing.unit || "whole",
    }));

    if (tokenStorage.getAccessToken() && items.length > 0) {
      setShoppingSaving(true);
      setSaveError("");
      try {
        const res = await apiPost<{ data: { share_token?: string } }>(
          "/shopping",
          { name: recipe.title, items },
        );
        setShoppingShareToken(res.data?.share_token ?? null);
        setIsShoppingListSaved(true);
      } catch (e) {
        setSaveError(
          e instanceof ApiError
            ? e.message
            : "Could not save shopping list. Please try again.",
        );
      } finally {
        setShoppingSaving(false);
      }
      return;
    }

    try {
      const raw = localStorage.getItem("shopping_list_items");
      const current = raw ? (JSON.parse(raw) as unknown[]) : [];
      const merged = [
        ...current,
        ...items.map((item, idx) => ({
          id: `recipe-${recipe.id}-${idx}-${Date.now()}`,
          name: item.name,
          quantity: item.quantity,
          unit: item.unit,
          price: 100,
          checked: false,
        })),
      ];
      localStorage.setItem("shopping_list_items", JSON.stringify(merged));
      setIsShoppingListSaved(true);
    } catch {
      setIsShoppingListSaved(true);
    }
  };

  useEffect(() => {
    apiGet<{ data: RecipeCardData[] }>("/recipes", { limit: 5 })
      .then(({ data }) =>
        setRelated(data.filter((r) => r.id !== id).slice(0, 4)),
      )
      .catch(() => setRelated("error"));
  }, [id]);

  useEffect(() => {
    apiGet<{ data: RecipeDetailData }>(`/recipes/${id}`)
      .then(({ data }) => {
        setRecipe(data);
        setLoading(false);
      })
      .catch((error: unknown) => {
        if (error instanceof ApiError && error.status === 402) {
          setPremiumRequired(true);
          setLoading(false);
          return;
        }
        // Fallback to placeholder recipe
        const placeholder = PLACEHOLDER_RECIPES.find((r) => r.id === id);
        if (placeholder) {
          // Enrich placeholder with dummy ingredients and steps if not already provided
          const enriched: RecipeDetailData = {
            prep_time_mins: 15,
            cook_time_mins: placeholder.total_time_mins - 15,
            serving_size: 4,
            macros: {
              protein_g: 22,
              carbs_g: 45,
              fat_g: 12,
              fibre_g: 4,
            },
            ...placeholder,
          };

          if (placeholder.ingredients && placeholder.steps) {
            // Already fully defined in the placeholder data store
          } else if (placeholder.slug === "swahili-mahamri") {
            enriched.ingredients = [
              { name: "all-purpose flour", quantity: 3, unit: "cups" },
              { name: "instant yeast", quantity: 1, unit: "tsp" },
              { name: "ground cardamom", quantity: 1, unit: "tsp" },
              { name: "sugar", quantity: 0.5, unit: "cup" },
              { name: "heavy coconut milk", quantity: 1, unit: "cup" },
              {
                name: "vegetable oil (for deep frying)",
                quantity: 500,
                unit: "ml",
              },
            ];
            enriched.steps = [
              {
                order: 1,
                instruction:
                  "In a bowl, mix flour, yeast, sugar, and ground cardamom.",
              },
              {
                order: 2,
                instruction:
                  "Gradually add coconut milk, kneading until you have a smooth, non-sticky dough.",
              },
              {
                order: 3,
                instruction:
                  "Divide dough into 4 balls. Roll each ball into a circle and cut into quarters.",
              },
              {
                order: 4,
                instruction:
                  "Heat oil on medium-high. Deep fry the triangles until golden brown and puffed.",
              },
            ];
          } else if (placeholder.slug === "kenyan-githeri") {
            enriched.ingredients = [
              { name: "boiled maize (corn)", quantity: 2, unit: "cups" },
              { name: "boiled red beans", quantity: 2, unit: "cups" },
              { name: "onion, chopped", quantity: 1, unit: "large" },
              { name: "tomatoes, chopped", quantity: 2, unit: "medium" },
              { name: "garlic cloves, minced", quantity: 2, unit: "whole" },
              { name: "vegetable oil", quantity: 2, unit: "tbsp" },
              { name: "curry powder & salt", quantity: 1, unit: "tsp" },
            ];
            enriched.steps = [
              {
                order: 1,
                instruction:
                  "Heat oil in a pot and sauté the chopped onion and minced garlic until soft.",
              },
              {
                order: 2,
                instruction:
                  "Add the tomatoes and curry powder. Cook until the tomatoes form a thick paste.",
              },
              {
                order: 3,
                instruction:
                  "Toss in the pre-boiled maize and beans, mixing thoroughly.",
              },
              {
                order: 4,
                instruction:
                  "Pour in 1 cup of water, cover, and let it simmer for 15 minutes to blend the flavors.",
              },
            ];
          } else if (placeholder.slug === "millet-uji-groundnuts") {
            enriched.ingredients = [
              { name: "millet flour", quantity: 0.5, unit: "cup" },
              { name: "water", quantity: 3, unit: "cups" },
              { name: "lemon juice or sour milk", quantity: 2, unit: "tbsp" },
              { name: "sugar to taste", quantity: 3, unit: "tbsp" },
              { name: "roasted groundnuts", quantity: 0.5, unit: "cup" },
            ];
            enriched.steps = [
              {
                order: 1,
                instruction:
                  "Mix millet flour with 1 cup of cold water until smooth.",
              },
              {
                order: 2,
                instruction:
                  "Bring the remaining 2 cups of water to a boil in a pot.",
              },
              {
                order: 3,
                instruction:
                  "Pour the flour paste into the boiling water while stirring continuously to avoid lumps.",
              },
              {
                order: 4,
                instruction:
                  "Simmer on low heat for 10 minutes. Add lemon juice and sugar, then serve warm with groundnuts.",
              },
            ];
          } else if (placeholder.slug === "fried-tilapia-ugali") {
            enriched.ingredients = [
              {
                name: "whole tilapia fish, cleaned and scaled",
                quantity: 1,
                unit: "whole",
              },
              { name: "maize flour (for ugali)", quantity: 2, unit: "cups" },
              {
                name: "sukuma wiki (kale), chopped",
                quantity: 1,
                unit: "bunch",
              },
              { name: "onion, finely chopped", quantity: 1, unit: "medium" },
              { name: "tomato, chopped", quantity: 1, unit: "large" },
              { name: "vegetable oil", quantity: 250, unit: "ml" },
            ];
            enriched.steps = [
              {
                order: 1,
                instruction:
                  "Make shallow cuts on the fish. Season with salt and deep fry until crispy and golden.",
              },
              {
                order: 2,
                instruction:
                  "In a pot, bring 3 cups of water to a boil, slowly add maize flour, and stir to form a firm Ugali.",
              },
              {
                order: 3,
                instruction:
                  "Sauté the chopped onion in a pan, add tomatoes, and then cook the sukuma wiki for 5 minutes.",
              },
              {
                order: 4,
                instruction:
                  "Serve the hot fried tilapia alongside the Ugali and sukuma wiki.",
              },
            ];
          } else if (placeholder.slug === "mursik-with-ugali") {
            enriched.ingredients = [
              {
                name: "sour milk (fermented in gourd)",
                quantity: 500,
                unit: "ml",
              },
              {
                name: "millet or maize flour (for ugali)",
                quantity: 2,
                unit: "cups",
              },
              { name: "water", quantity: 3, unit: "cups" },
              {
                name: "charcoal ash (from Senetwet tree)",
                quantity: 0.5,
                unit: "tsp",
              },
            ];
            enriched.steps = [
              {
                order: 1,
                instruction:
                  "Prepare the gourd by smoking it with embers of the Senetwet tree.",
              },
              {
                order: 2,
                instruction:
                  "Pour milk into the gourd and let it ferment for 3 to 5 days.",
              },
              {
                order: 3,
                instruction:
                  "Prepare hot firm Ugali using millet or maize flour.",
              },
              {
                order: 4,
                instruction:
                  "Serve the hot Ugali alongside the cold, rich, traditional Mursik.",
              },
            ];
          } else {
            // Default placeholder ingredients and steps
            enriched.ingredients = [
              {
                name: "Main ingredient for " + placeholder.title,
                quantity: 500,
                unit: "g",
              },
              { name: "Secondary ingredient", quantity: 2, unit: "tbsp" },
              { name: "Salt and seasoning", quantity: 1, unit: "tsp" },
            ];
            enriched.steps = [
              {
                order: 1,
                instruction: `Prepare the ingredients for ${placeholder.title}.`,
              },
              {
                order: 2,
                instruction:
                  "Combine ingredients in a pan and cook on medium heat.",
              },
              { order: 3, instruction: "Season to taste and serve warm!" },
            ];
          }
          setRecipe(enriched);
          setIsSample(true);
        } else {
          setRecipe(null);
          setLoadFailed(!(error instanceof ApiError && error.status === 404));
        }
        setLoading(false);
      });
  }, [id]);

  if (loading) {
    return (
      <div
        role="status"
        className="flex min-h-[60dvh] items-center justify-center"
      >
        <div className="h-8 w-8 animate-spin motion-reduce:animate-none rounded-full border-4 border-caramel border-t-transparent" />
        <span className="sr-only">Loading recipe</span>
      </div>
    );
  }

  if (premiumRequired) {
    return (
      <div className="page flex min-h-[60dvh] flex-col items-center justify-center text-center">
        <span className="eyebrow">Exclusive Pro Recipe</span>
        <h1 className="font-display text-3xl font-bold text-ink mt-2">
          Premium subscription required
        </h1>
        <p className="mt-3 max-w-md text-sm text-muted">
          This special recipe is reserved for Caramel Silver & Bronze members.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button
            variant="primary"
            onClick={() =>
              openPremiumModal({
                featureName: "Exclusive Pro Recipe",
                featureDescription:
                  "Upgrade to Caramel Silver or Bronze to unlock this special recipe.",
              })
            }
          >
            Upgrade to Premium
          </Button>
          <Link
            to="/recipes"
            className="rounded-full px-6 py-2.5 text-xs font-semibold text-caramel hover:underline"
          >
            Back to Recipes
          </Link>
        </div>
      </div>
    );
  }

  if (!recipe) {
    return (
      <div className="page flex min-h-[60dvh] flex-col items-center justify-center text-center">
        <h1 className="font-display text-2xl font-bold text-ink">
          {loadFailed ? "Couldn't load this recipe" : "Recipe not found"}
        </h1>
        <p className="mt-2 text-sm text-muted">
          {loadFailed
            ? "Check your connection and try again."
            : "The recipe you are looking for does not exist or has been removed."}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {loadFailed && (
            <Button variant="primary" onClick={onRetry}>
              Try again
            </Button>
          )}
          <Link
            to="/browse"
            className="rounded-full px-6 py-2.5 text-xs font-semibold text-caramel hover:underline"
          >
            Back to Browse
          </Link>
        </div>
      </div>
    );
  }

  const prepTime = recipe.prep_time_mins ?? 15;
  const cookTime =
    recipe.cook_time_mins ??
    (recipe.total_time_mins ? Math.max(0, recipe.total_time_mins - prepTime) : 20);
  // const totalTime = recipe.total_time_mins || (prepTime + cookTime);

  const metrics = [
    { icon: Clock, label: "Prep Time", value: `${prepTime} Min` },
    { icon: Clock, label: "Cook Time", value: `${cookTime} Min` },
    { icon: Users, label: "Servings", value: recipe.serving_size || 4 },
  ];
  const macros = [
    ["Protein", recipe.macros?.protein_g],
    ["Fat", recipe.macros?.fat_g],
    ["Carbs", recipe.macros?.carbs_g],
    ["Fibre", recipe.macros?.fibre_g],
  ];
  const allergens: string[] = recipe.allergy_alerts?.length
    ? recipe.allergy_alerts
    : recipe.allergens ?? [];
  const sectionTitle = "font-display text-lg font-semibold text-ink";
  const label = "text-[10px] font-medium uppercase tracking-[0.2em] text-subtle";

  return (
    <div className="page pt-6 md:pt-8 font-sans text-ink">
      {isSample && (
        <p role="status" className="mb-4 text-sm text-muted">
          The kitchen server is unavailable, so this is sample recipe content.
        </p>
      )}

      {/* Hero Image Banner */}
      <div className="relative flex min-h-[360px] sm:min-h-[440px] w-full flex-col justify-end overflow-hidden rounded-3xl shadow-lg lg:aspect-[21/9]">
        <img
          src={recipe.thumbnail_url || "/tuscan-pasta-hero.jpg"}
          alt={recipe.title}
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-espresso/90 via-espresso/45 to-transparent" />

        <div className="relative p-6 sm:p-10 text-white">
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <span className="rounded-full bg-caramel px-3 py-1 text-[10px] font-medium uppercase tracking-[0.2em]">
              {recipe.course || "Main"}
            </span>
            {recipe.difficulty && (
              <span className="rounded-full bg-white/20 backdrop-blur-md px-3 py-1 text-[10px] font-medium uppercase tracking-[0.2em]">
                {recipe.difficulty}
              </span>
            )}
          </div>

          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight mb-2">
            {recipe.title}
          </h1>
          {recipe.description && (
            <p className="max-w-2xl text-sm lg:text-base font-light text-white/90 leading-relaxed">
              {recipe.description}
            </p>
          )}
        </div>
      </div>

      {/* Metrics & Action Bar */}
      <div className="card mt-6 flex flex-wrap items-center justify-between gap-6">
        <dl className="flex flex-wrap gap-x-10 gap-y-4">
          {metrics.map(({ icon: Icon, label: name, value }) => (
            <div key={name}>
              <dt className={`${label} flex items-center gap-1.5 mb-1`}>
                <Icon size={13} aria-hidden /> {name}
              </dt>
              <dd className="text-sm font-bold text-ink">{value}</dd>
            </div>
          ))}
        </dl>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="primary"
            aria-pressed={isSaved}
            disabled={saving}
            icon={
              <Bookmark size={16} className={isSaved ? "fill-current" : ""} />
            }
            onClick={toggleSave}
          >
            {isSaved ? "Saved" : "Save Recipe"}
          </Button>
          <Button
            variant="outline"
            aria-pressed={isInMealPlan}
            icon={
              <CalendarPlus
                size={16}
                className={isInMealPlan ? "text-caramel" : ""}
              />
            }
            onClick={toggleMealPlan}
          >
            {isInMealPlan ? "Added to Meal Plan" : "Add to Meal Plan"}
          </Button>
          <Button
            variant="outline"
            aria-pressed={isShoppingListSaved}
            disabled={shoppingSaving}
            icon={
              <ShoppingCart
                size={16}
                className={isShoppingListSaved ? "text-caramel" : ""}
              />
            }
            onClick={handleAddToShoppingList}
          >
            {shoppingSaving
              ? "Saving…"
              : isShoppingListSaved
                ? "Shopping List Saved"
                : "Add to shopping list"}
          </Button>
          {shoppingShareToken && (
            <Link
              to={`/shopping/shared/${shoppingShareToken}`}
              className="text-xs font-semibold text-caramel hover:underline"
            >
              View shared list
            </Link>
          )}
        </div>
        {saveError && (
          <p role="alert" className="w-full text-sm text-red-600">
            {saveError}
          </p>
        )}
      </div>

      {/* Allergen Advisory Alert */}
      <AllergenAlert allergens={allergens} className="mt-6" />

      {/* Main Content 2-Column Layout */}
      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
        {/* Left Sidebar Column (4 cols) */}
        <div className="min-w-0 lg:col-span-4 space-y-4">
          {/* Customer Reviews / Rating Module */}
          <RecipeRatingModule
            recipeId={recipe.id}
            avgRating={recipe.avg_rating ?? 0}
            ratingCount={recipe.rating_count ?? 0}
          />

          {/* Profile Card */}
          {(recipe.course || (recipe.cuisine_origin?.length ?? 0) > 0 || (recipe.dietary_flags?.length ?? 0) > 0 ||
            (recipe.taste_tags?.length ?? 0) > 0) && (
            <div className="card space-y-4">
              <h2 className={sectionTitle}>Profile</h2>

              {(
                [
                  ["Category", recipe.dish_category],
                  ["Course", recipe.courses ?? recipe.course],
                  ["Meal", recipe.meals ?? recipe.meal],
                  ["Cuisine", recipe.cuisine_origin],
                ] as const
              ).map(([name, value]) => {
                const values: string[] = [value ?? []].flat().filter(Boolean) as string[];
                return values.length > 0 && (
                  <div key={name}>
                    <span className={`${label} block mb-2`}>{name}</span>
                    <div className="flex flex-wrap gap-2">
                      {values.map((v) => (
                        <span key={v} className="rounded-full bg-surface text-muted text-xs font-medium px-3.5 py-1.5 capitalize">
                          {v.replace(/_/g, " ")}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}

              {(recipe.dietary_flags?.length ?? 0) > 0 && (
                <div>
                  <span className={`${label} block mb-2`}>Dietary Flags</span>
                  <div className="flex flex-wrap gap-2">
                    {recipe.dietary_flags!.map((flag: string) => (
                      <span
                        key={flag}
                        className="rounded-full bg-caramel/10 text-caramel text-xs font-semibold px-3.5 py-1.5 capitalize"
                      >
                        {flag.replace(/_/g, " ")}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {(recipe.taste_tags?.length ?? 0) > 0 && (
                <div>
                  <span className={`${label} block mb-2`}>Taste Tags</span>
                  <div className="flex flex-wrap gap-2">
                    {recipe.taste_tags!.map((tag: string) => (
                      <span
                        key={tag}
                        className="rounded-full bg-surface text-muted text-xs font-medium px-3.5 py-1.5 capitalize"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Nutrition Card */}
          <div className="card space-y-4">
            <div className="flex justify-between items-baseline">
              <h2 className={sectionTitle}>Nutrition</h2>
              <span className={label}>Per serving</span>
            </div>

            <div className="flex items-baseline gap-1">
              <span className="text-5xl font-extrabold tracking-tight text-caramel">
                {recipe.calories ?? "–"}
              </span>
              <span className="text-sm font-semibold text-muted">kcal</span>
            </div>

            <dl className="grid grid-cols-4 gap-2">
              {macros.map(([name, grams]) => (
                <div key={name} className="rounded-xl bg-surface p-2">
                  <dt className="text-[9px] font-bold uppercase tracking-wider text-subtle">
                    {name}
                  </dt>
                  <dd className="mt-1 text-sm font-bold text-ink">
                    {grams != null ? `${grams}g` : "–"}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Ingredients Card */}
          <div className="card space-y-4">
            <h2 className={sectionTitle}>Ingredients</h2>

            {!recipe.ingredients?.length && (
              <p className="text-sm text-muted">No ingredients listed yet.</p>
            )}
            <ul className="space-y-3 text-sm">
              {recipe.ingredients?.map((item: RecipeIngredient, idx: number) => {
                const isChecked = checkedIngredients[idx] || false;
                const text =
                  `${item.quantity || ""} ${item.unit || ""} ${item.name}`.trim();
                return (
                  <li key={idx}>
                    <label className="flex items-start gap-3 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleIngredient(idx)}
                        className="mt-0.5 h-4 w-4 shrink-0 accent-caramel cursor-pointer"
                      />
                      <span
                        className={
                          isChecked
                            ? "line-through text-subtle"
                            : "font-medium text-ink"
                        }
                      >
                        {text}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Follow creator Card */}
          <div className="card space-y-4">
            <h2 className={sectionTitle}>Follow creator</h2>
            <a
              href="https://x.com/leotunakula"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-4 group rounded-full focus-visible:outline-2 focus-visible:outline-caramel"
            >
              <span
                aria-hidden
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-black text-white font-bold"
              >
                X
              </span>
              <span className="text-sm font-semibold text-muted group-hover:text-ink transition-colors">
                @leotunakula
              </span>
            </a>
            <a
              href="https://instagram.com/leotunakula.app"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-4 group rounded-full focus-visible:outline-2 focus-visible:outline-caramel"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-caramel/10 text-caramel">
                <Camera size={18} aria-hidden />
              </span>
              <span className="text-sm font-semibold text-muted group-hover:text-ink transition-colors">
                @leotunakula.app
              </span>
            </a>
          </div>

          {/* Recipe Video Card */}
          {recipe.video_url && (
            <div className="card space-y-4">
              <h2 className={sectionTitle}>Recipe Video</h2>
              <div className="relative aspect-video rounded-xl overflow-hidden">
                <iframe
                  src={
                    recipe.video_embed_url ||
                    recipe.video_url.replace("watch?v=", "embed/")
                  }
                  title={recipe.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allowFullScreen
                  className="absolute inset-0 h-full w-full border-0"
                />
              </div>
            </div>
          )}
        </div>

        {/* Right Main Column: Cooking Steps (8 cols) */}
        <div className="min-w-0 lg:col-span-8">
          <h2 className="sr-only">Method</h2>
          {!recipe.steps?.length && (
            <p className="text-sm text-muted">No cooking steps listed yet.</p>
          )}
          <ol className="space-y-12">
            {recipe.steps?.map((step: RecipeStep, idx: number) => {
              const stepNum = step.order || idx + 1;
              return (
                <li key={idx} className="relative pl-14">
                  {/* Timeline segment to the next step */}
                  {idx < (recipe.steps?.length ?? 0) - 1 && (
                    <span
                      aria-hidden
                      className="absolute left-5 top-10 -bottom-12 w-px bg-caramel/30"
                    />
                  )}
                  <span
                    aria-hidden
                    className="absolute left-0 top-0 w-10 h-10 rounded-full bg-caramel/10 text-caramel font-bold text-sm flex items-center justify-center"
                  >
                    {stepNum}
                  </span>

                  <h3 className="font-bold text-base text-ink mb-1">
                    Step {stepNum}
                  </h3>
                  <p className="text-sm text-muted leading-relaxed">
                    {step.instruction}
                  </p>

                  {(step.tips?.length ?? 0) > 0 && (
                    <div className="mt-3 rounded-xl bg-caramel/10 px-4 py-3">
                      <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-caramel">
                        <Lightbulb size={13} aria-hidden />
                        {step.tips!.length === 1 ? "Tip" : "Tips"}
                      </p>
                      {step.tips!.length === 1 ? (
                        <p className="text-sm leading-relaxed text-ink">
                          {step.tips![0]}
                        </p>
                      ) : (
                        <ul className="list-disc space-y-1.5 pl-4 text-sm leading-relaxed text-ink">
                          {step.tips!.map((tip: string, tipIndex: number) => (
                            <li key={tipIndex}>{tip}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}

                  {(step.images?.length ?? 0) > 0 && (
                    <StepImageCarousel
                      images={step.images!}
                      stepTitle={`Step ${stepNum}`}
                    />
                  )}
                </li>
              );
            })}
          </ol>

          {/* Comments Section right below recipe steps */}
          <RecipeComments />
        </div>
      </div>

      {/* You Might Also Like Section */}
      <section className="reveal mt-20">
        <h2 className="font-display text-2xl font-bold text-ink mb-8">
          More recipes to try
        </h2>
        {related === null ? (
          <p role="status" className="text-sm text-muted">
            Loading recipes…
          </p>
        ) : related === "error" ? (
          <p className="text-sm text-muted">
            More recipes are unavailable right now.
          </p>
        ) : related.length === 0 ? (
          <p className="text-sm text-muted">No other recipes yet.</p>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-8">
            {related.map((r) => (
              <RecipeCard
                key={r.id}
                recipe={{ ...r, avg_rating: r.avg_rating ?? 0 }}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
