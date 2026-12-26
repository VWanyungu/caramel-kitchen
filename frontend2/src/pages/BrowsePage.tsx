import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { apiGet } from "../lib/api";
import { FiltersModal } from "../components/FiltersModal";
import { RecipeGrid } from "../components/RecipeGrid";
import { SearchFilterBar } from "../components/SearchFilterBar";
import { CategoriesGrid } from "../components/CategoriesGrid";
import { EMPTY_FILTERS, type RecipeFilters } from "../features/browse/types";
import { useRecipes, type BrowseTab } from "../features/browse/useRecipes";
import { PLACEHOLDER_RECIPES } from "../features/browse/placeholderRecipes";

const DEFAULT_CATEGORIES = [
  "rice_dishes",
  "chicken_dishes",
  "beef_dishes",
  "legume_dishes",
  "vegetable_dishes",
  "breakfast",
  "snacks",
];

export function BrowsePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const qParam = searchParams.get("q") || "";
  const tabParam = searchParams.get("tab");
  const sortParam = searchParams.get("sort");

  const initialTab: BrowseTab =
    tabParam === "categories" ||
    tabParam === "trending" ||
    tabParam === "new" ||
    tabParam === "for_you" ||
    tabParam === "saved"
      ? tabParam
      : sortParam === "trending"
        ? "trending"
        : "recipes";

  const [filters, setFilters] = useState<RecipeFilters>(() => ({
    ...EMPTY_FILTERS,
    q: qParam,
  }));
  const [prevQParam, setPrevQParam] = useState(qParam);
  const [prevNavKey, setPrevNavKey] = useState(`${tabParam}|${sortParam}`);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [categories, setCategories] = useState<string[]>(DEFAULT_CATEGORIES);
  const [activeTab, setActiveTab] = useState<BrowseTab>(initialTab);
  const navigate = useNavigate();

  // Sync URL search query & tab/sort params into state without an effect.
  if (qParam !== prevQParam) {
    setPrevQParam(qParam);
    setFilters((f) => ({ ...f, q: qParam }));
  }
  const navKey = `${tabParam}|${sortParam}`;
  if (navKey !== prevNavKey) {
    setPrevNavKey(navKey);
    setActiveTab(initialTab);
  }

  const handleQueryChange = (q: string) => {
    setFilters((f) => (f.q === q ? f : { ...f, q }));
    if (q !== qParam) {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (q) {
            next.set("q", q);
          } else {
            next.delete("q");
          }
          return next;
        },
        { replace: true },
      );
    }
  };

  useEffect(() => {
    let cancelled = false;
    apiGet<{ data: Record<string, number> }>("/categories", undefined, {
      auth: false,
    })
      .then(({ data }) => {
        if (cancelled) return;
        const keys = Object.keys(data);
        if (keys.length > 0) setCategories(keys);
      })
      .catch(() => {
        // Keep DEFAULT_CATEGORIES fallback if categories endpoint is unreachable.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const { recipes, status, authRequired, hasMore, loadMore } = useRecipes(
    filters,
    activeTab,
  );

  const handleSelectCategory = (catKey: string) => {
    if (catKey === "rift_valley") {
      setFilters((prev) => ({
        ...prev,
        category: "",
        cuisine: ["rift_valley"],
      }));
    } else {
      setFilters((prev) => ({
        ...prev,
        category: catKey,
        cuisine: [],
      }));
    }
    setActiveTab("recipes");
  };

  const handleSurpriseMe = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const pool = recipes.length > 0 ? recipes : PLACEHOLDER_RECIPES;
    if (pool.length > 0) {
      const randomIndex = Math.floor(Math.random() * pool.length);
      const selectedRecipe = pool[randomIndex];
      navigate(`/recipes/${selectedRecipe.id}`);
    }
  };

  const showingCategories = activeTab === "categories";

  return (
    <div className="min-h-screen w-screen md:w-full overflow-hidden">
      <div className="lg:px-52">
        <SearchFilterBar
          query={filters.q}
          onQueryChange={handleQueryChange}
          onOpenFilters={() => setFiltersOpen(true)}
          filters={filters}
          onFiltersChange={(next) => {
            setFilters(next);
            if (activeTab === "categories") setActiveTab("recipes");
          }}
          activeTab={activeTab}
          onActiveTabChange={setActiveTab}
        />

        <FiltersModal
          open={filtersOpen}
          onClose={() => setFiltersOpen(false)}
          categories={categories}
          filters={filters}
          onApply={(next) => {
            setFilters(next);
            if (activeTab === "categories") setActiveTab("recipes");
          }}
        />

        <main className="px-3 pb-8 lg:px-24 relative overflow-hidden min-h-125">
          {!showingCategories ? (
            <div className="transition-all duration-500 ease-in-out opacity-100 translate-y-0 scale-100">
              {authRequired ? (
                <div className="py-16 text-center space-y-4">
                  <p className="text-muted">
                    Sign in to view your saved recipes.
                  </p>
                  <Link
                    to="/login"
                    state={{ from: { pathname: "/recipes" } }}
                    className="inline-block rounded-full bg-caramel px-6 py-2.5 text-xs font-semibold text-white hover:bg-caramel/90"
                  >
                    Sign in
                  </Link>
                </div>
              ) : (
                <RecipeGrid
                  recipes={recipes}
                  status={status}
                  hasMore={hasMore}
                  onLoadMore={loadMore}
                />
              )}
            </div>
          ) : (
            <div className="transition-all duration-500 ease-in-out opacity-100 translate-y-0 scale-100">
              <CategoriesGrid
                onSelectCategory={handleSelectCategory}
                onSurpriseMe={handleSurpriseMe}
              />
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
