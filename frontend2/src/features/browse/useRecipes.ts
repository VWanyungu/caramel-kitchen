import { useEffect, useState } from "react";
import { apiGet, ApiError } from "../../lib/api";
import { tokenStorage } from "../../lib/tokenStorage";
import {
  EMPTY_FILTERS,
  hasActiveFilters,
  type RecipeCard,
  type RecipeFilters,
} from "./types";

type Status = "loading" | "success" | "error";
export type BrowseTab =
  | "recipes"
  | "categories"
  | "trending"
  | "new"
  | "for_you"
  | "saved";

interface RecipesResponse {
  data: RecipeCard[];
  meta?: { after_id?: string | null; offset?: number; count?: number };
}

interface FeedResponse {
  data: {
    for_you: RecipeCard[];
    trending?: RecipeCard[];
  };
}

interface SavedRecipeRow {
  saved_at: string;
  recipe: RecipeCard;
}

const PAGE_SIZE = 20;

const CUISINE_ALIASES: Record<string, string[]> = {
  kenyan: ["kenyan", "coastal", "central", "western", "nyanza", "rift_valley"],
  "east african": ["east_african", "east_african_inspired", "kenyan"],
  east_african: ["east_african", "east_african_inspired"],
  african: [
    "kenyan",
    "east_african",
    "east_african_inspired",
    "west_african",
  ],
  indian: ["south_asian", "south_asian_inspired", "indian"],
  italian: ["italian", "mediterranean_inspired"],
  chinese: ["asian_inspired", "chinese"],
  japanese: ["asian_inspired", "japanese"],
  korean: ["asian_inspired", "korean"],
  thai: ["thai_inspired", "thai"],
  mexican: ["mexican", "mexican_inspired"],
  "other international cuisines": [
    "international",
    "french_inspired",
    "greek",
    "spanish_inspired",
    "american_inspired",
    "middle_eastern_inspired",
    "tropical_inspired",
  ],
};

const COURSE_ALIASES: Record<string, string> = {
  "starter/appetizer": "appetizer",
  "main course": "main",
  "side dish": "side",
  dessert: "dessert",
  snack: "snack",
};

const MEAL_ALIASES: Record<string, string> = {
  breakfast: "breakfast",
  lunch: "lunch",
  dinner: "dinner",
  "tea time": "snack",
  snack: "snack",
};

const METHOD_ALIASES: Record<string, string> = {
  boiling: "boiling",
  frying: "frying",
  baking: "baking",
  grilling: "grilling",
  roasting: "roasting",
  steaming: "steaming",
  "air frying": "air_frying",
  "no-cooking": "no_cook",
};

function normalizeDietary(flag: string): string {
  return flag.trim().toLowerCase().replace(/[-\s]+/g, "_");
}

function normalizeCuisines(cuisines: string[]): string[] {
  const out = new Set<string>();
  for (const item of cuisines) {
    const key = item.trim().toLowerCase();
    const mapped = CUISINE_ALIASES[key];
    if (mapped) {
      mapped.forEach((m) => out.add(m));
    } else if (key) {
      out.add(key.replace(/[-\s]+/g, "_"));
    }
  }
  return Array.from(out);
}

function resolveTimeBounds(filters: RecipeFilters) {
  let minTime = filters.minTime;
  let maxTime = filters.maxTime;

  for (const bucket of filters.cookingTimes) {
    if (bucket === "Under 15 minutes") {
      maxTime = maxTime !== undefined ? Math.min(maxTime, 15) : 15;
    } else if (bucket === "15–30 minutes") {
      minTime = minTime !== undefined ? Math.min(minTime, 15) : 15;
      maxTime = maxTime !== undefined ? Math.max(maxTime, 30) : 30;
    } else if (bucket === "30–60 minutes") {
      minTime = minTime !== undefined ? Math.min(minTime, 30) : 30;
      maxTime = maxTime !== undefined ? Math.max(maxTime, 60) : 60;
    } else if (bucket === "60+ minutes") {
      minTime = minTime !== undefined ? Math.min(minTime, 60) : 60;
    }
  }

  return { minTime, maxTime };
}

function buildFilterQuery(filters: RecipeFilters) {
  const cuisines = normalizeCuisines(filters.cuisine);
  const dietary = filters.dietary.map(normalizeDietary).filter(Boolean);
  const tastes = filters.tastes.map((t) => t.trim().toLowerCase()).filter(Boolean);
  const firstCourse = filters.courses[0]
    ? COURSE_ALIASES[filters.courses[0].toLowerCase()] ??
      filters.courses[0].toLowerCase()
    : undefined;
  const firstMeal = filters.meals[0]
    ? MEAL_ALIASES[filters.meals[0].toLowerCase()] ??
      filters.meals[0].toLowerCase()
    : undefined;
  const firstMethod = filters.cookingMethods[0]
    ? METHOD_ALIASES[filters.cookingMethods[0].toLowerCase()] ??
      filters.cookingMethods[0].toLowerCase().replace(/[-\s]+/g, "_")
    : undefined;
  const { minTime, maxTime } = resolveTimeBounds(filters);

  return {
    category: filters.category || undefined,
    cuisine: cuisines.length ? cuisines.join(",") : undefined,
    difficulty: filters.difficulty || undefined,
    dietary: dietary.length ? dietary.join(",") : undefined,
    course: firstCourse,
    meal: firstMeal,
    cooking_method: firstMethod,
    taste: tastes.length ? tastes.join(",") : undefined,
    min_time: minTime,
    max_time: maxTime,
    access_level: filters.accessLevel || undefined,
  };
}

export function useRecipes(
  filters: RecipeFilters = EMPTY_FILTERS,
  activeTab: BrowseTab = "recipes",
) {
  const [recipes, setRecipes] = useState<RecipeCard[]>([]);
  const [status, setStatus] = useState<Status>("loading");
  const [authRequired, setAuthRequired] = useState(false);
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(false);

  const isSearch = filters.q.trim().length > 0;
  const isFiltered = !isSearch && hasActiveFilters(filters);
  const filterKey = JSON.stringify(filters);

  useEffect(() => {
    if (activeTab === "categories") return;

    let cancelled = false;
    const reset = () => {
      setStatus("loading");
      setAuthRequired(false);
      setRecipes([]);
      setOffset(0);
      setHasMore(false);
    };
    reset();

    async function fetchInitial() {
      try {
        const filterQuery = buildFilterQuery(filters);

        if (activeTab === "saved") {
          if (!tokenStorage.getAccessToken()) {
            if (!cancelled) {
              setAuthRequired(true);
              setStatus("success");
            }
            return;
          }
          const res = await apiGet<{ data: SavedRecipeRow[] }>("/me/saved", {
            limit: 50,
          });
          if (cancelled) return;
          const unique = [
            ...new Map(
              res.data.map((row) => [row.recipe.id, row.recipe]),
            ).values(),
          ];
          setRecipes(unique);
          setHasMore(false);
          setStatus("success");
          return;
        }

        if (activeTab === "for_you" && !isSearch && !isFiltered) {
          if (tokenStorage.getAccessToken()) {
            try {
              const res = await apiGet<FeedResponse>("/feed/for-you", {
                limit: PAGE_SIZE,
              });
              if (cancelled) return;
              const items = res.data?.for_you ?? [];
              if (items.length > 0) {
                setRecipes(items);
                setOffset(items.length);
                setHasMore(false);
                setStatus("success");
                return;
              }
            } catch (e) {
              if (!(e instanceof ApiError && e.status === 401)) throw e;
            }
          }
        }

        if (activeTab === "trending" && !isSearch && !isFiltered) {
          const res = await apiGet<RecipesResponse>("/recipes/trending", {
            limit: PAGE_SIZE,
          });
          if (cancelled) return;
          if (res.data.length > 0) {
            setRecipes(res.data);
            setOffset(res.data.length);
            setHasMore(false);
            setStatus("success");
            return;
          }
          // Fall back to engagement-sorted live recipes when no recipe was published in the last 7 days.
          const fallbackRes = await apiGet<RecipesResponse>("/recipes", {
            limit: PAGE_SIZE,
            offset: 0,
          });
          if (cancelled) return;
          setRecipes(fallbackRes.data);
          setOffset(fallbackRes.data.length);
          setHasMore(fallbackRes.data.length === PAGE_SIZE);
          setStatus("success");
          return;
        }

        if (isSearch) {
          const res = await apiGet<RecipesResponse>("/recipes/search", {
            q: filters.q.trim(),
            ...filterQuery,
            limit: PAGE_SIZE,
            offset: 0,
          });
          if (cancelled) return;
          setRecipes(res.data);
          setOffset(res.data.length);
          setHasMore(res.data.length === PAGE_SIZE);
          setStatus("success");
          return;
        }

        const res = await apiGet<RecipesResponse>("/recipes", {
          ...filterQuery,
          ...(activeTab === "new" ? { sort: "newest" } : {}),
          limit: PAGE_SIZE,
          offset: 0,
        });
        if (cancelled) return;
        setRecipes(res.data);
        setOffset(res.data.length);
        setHasMore(res.data.length === PAGE_SIZE);
        setStatus("success");
      } catch (e) {
        if (cancelled) return;
        if (e instanceof ApiError && e.status === 401 && activeTab === "saved") {
          setAuthRequired(true);
          setStatus("success");
          return;
        }
        setStatus("error");
      }
    }

    void fetchInitial();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterKey, activeTab]);

  const loadMore = async () => {
    try {
      const filterQuery = buildFilterQuery(filters);
      if (isSearch) {
        const res = await apiGet<RecipesResponse>("/recipes/search", {
          q: filters.q.trim(),
          ...filterQuery,
          limit: PAGE_SIZE,
          offset,
        });
        setRecipes((prev) => [...prev, ...res.data]);
        setOffset((prev) => prev + res.data.length);
        setHasMore(res.data.length === PAGE_SIZE);
      } else {
        const res = await apiGet<RecipesResponse>("/recipes", {
          ...filterQuery,
          ...(activeTab === "new" ? { sort: "newest" } : {}),
          limit: PAGE_SIZE,
          offset,
        });
        setRecipes((prev) => [...prev, ...res.data]);
        setOffset((prev) => prev + res.data.length);
        setHasMore(res.data.length === PAGE_SIZE);
      }
    } catch {
      setHasMore(false);
    }
  };

  return { recipes, status, authRequired, hasMore, loadMore };
}
