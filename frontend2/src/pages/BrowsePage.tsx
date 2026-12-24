import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { apiGet } from "../lib/api";
import { FiltersModal } from "../components/FiltersModal";
import { RecipeGrid } from "../components/RecipeGrid";
import { SearchFilterBar } from "../components/SearchFilterBar";
import { CategoriesGrid } from "../components/CategoriesGrid";
import { EMPTY_FILTERS, type RecipeFilters } from "../features/browse/types";
import { useRecipes } from "../features/browse/useRecipes";
import { PLACEHOLDER_RECIPES } from "../features/browse/placeholderRecipes";

type ActiveTab = "recipes" | "categories" | "trending" | "new" | "for_you";

export function BrowsePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const qParam = searchParams.get("q") || "";

  const [filters, setFilters] = useState<RecipeFilters>(() => ({
    ...EMPTY_FILTERS,
    q: qParam,
  }));
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [categories, setCategories] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<ActiveTab>("recipes");
  const navigate = useNavigate();

  // Sync URL search query changes into local filters state
  useEffect(() => {
    setFilters((f) => ({ ...f, q: qParam }));
  }, [qParam]);

  // Sync internal filter query changes back to URL search params
  useEffect(() => {
    if (filters.q !== qParam) {
      setSearchParams(
        (prev) => {
          if (filters.q) {
            prev.set("q", filters.q);
          } else {
            prev.delete("q");
          }
          return prev;
        },
        { replace: true },
      );
    }
  }, [filters.q, qParam, setSearchParams]);

  const handleQueryChange = (q: string) => {
    setSearchParams(
      (prev) => {
        if (q) {
          prev.set("q", q);
        } else {
          prev.delete("q");
        }
        return prev;
      },
      { replace: true },
    );
  };

  useEffect(() => {
    apiGet<{ data: Record<string, number> }>("/categories", undefined, {
      auth: false,
    })
      .then(({ data }) => setCategories(Object.keys(data)))
      .catch(() => setCategories([]));
  }, []);

  const { recipes, status, hasMore, loadMore } = useRecipes(filters);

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

  const onRecipes = activeTab === "recipes";
  const onCategories = activeTab === "categories";
  const viewClass = (active: boolean) =>
    `transition-all duration-500 motion-reduce:transition-none ${
      active
        ? "opacity-100 translate-y-0"
        : "opacity-0 translate-y-4 pointer-events-none absolute inset-x-4 top-0"
    }`;

  return (
    <div className="min-h-screen">
      <div className="page py-6 md:py-8">
        <h1 className="sr-only">Browse recipes</h1>

        <SearchFilterBar
          query={filters.q}
          onQueryChange={handleQueryChange}
          onOpenFilters={() => setFiltersOpen(true)}
          filters={filters}
          onFiltersChange={setFilters}
          activeTab={activeTab}
          onActiveTabChange={setActiveTab}
        />

        <FiltersModal
          open={filtersOpen}
          onClose={() => setFiltersOpen(false)}
          categories={categories}
          filters={filters}
          onApply={(next) => setFilters(next)}
        />

        {/* overflow-clip, not hidden: hidden would capture the cards' .reveal scroll timeline */}
        <main className="relative -mx-4 min-h-125 overflow-clip px-4">
          {/* Recipes view */}
          <div className={viewClass(onRecipes)} inert={!onRecipes}>
            {recipes === PLACEHOLDER_RECIPES && (
              <p className="mb-6 text-sm text-muted">
                Showing sample recipes. Search and filters don't apply to these
                yet.
              </p>
            )}
            <RecipeGrid
              recipes={recipes}
              status={status}
              hasMore={hasMore}
              onLoadMore={loadMore}
            />
          </div>

          {/* Categories view */}
          <div className={viewClass(onCategories)} inert={!onCategories}>
            <CategoriesGrid
              onSelectCategory={handleSelectCategory}
              onSurpriseMe={handleSurpriseMe}
            />
          </div>

          {!onRecipes && !onCategories && (
            <p className="py-16 text-center text-muted">
              This tab isn't available yet. Browse Recipes or Categories in the
              meantime.
            </p>
          )}
        </main>
      </div>
    </div>
  );
}
