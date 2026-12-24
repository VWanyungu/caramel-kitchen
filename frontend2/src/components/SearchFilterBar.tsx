import {
  ClockPlus,
  CookingPot,
  Flame,
  Scroll,
  Search,
  SlidersHorizontal,
  UserStar,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "./ui";
import { EMPTY_FILTERS, type RecipeFilters } from "../features/browse/types";

const TABS = [
  { id: "recipes", label: "Recipes", Icon: CookingPot },
  { id: "categories", label: "Categories", Icon: Scroll },
  { id: "trending", label: "Trending", Icon: Flame },
  { id: "new", label: "New", Icon: ClockPlus },
  { id: "for_you", label: "For you", Icon: UserStar },
] as const;

interface SearchFilterBarProps {
  query: string;
  onQueryChange: (q: string) => void;
  onOpenFilters: () => void;
  filters: RecipeFilters;
  onFiltersChange: (next: RecipeFilters) => void;
  activeTab: "recipes" | "categories" | "trending" | "new" | "for_you";
  onActiveTabChange: (
    tab: "recipes" | "categories" | "trending" | "new" | "for_you",
  ) => void;
}

export function SearchFilterBar({
  query,
  onQueryChange,
  onOpenFilters,
  filters,
  onFiltersChange,
  activeTab,
  onActiveTabChange,
}: SearchFilterBarProps) {
  const [draft, setDraft] = useState(query);

  useEffect(() => {
    const timeout = setTimeout(() => onQueryChange(draft), 300);
    return () => clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft]);

  // Sync draft query when filters.q changes externally (e.g. on clear all)
  useEffect(() => {
    setDraft(filters.q);
  }, [filters.q]);

  // Build active filter chips for display
  const activeChips: { key: string; label: string; onClear: () => void }[] = [];

  if (filters.category) {
    activeChips.push({
      key: "category",
      label: `Category: ${filters.category.replaceAll("_", " ")}`,
      onClear: () => onFiltersChange({ ...filters, category: "" }),
    });
  }

  if (filters.difficulty) {
    activeChips.push({
      key: "difficulty",
      label: `Difficulty: ${filters.difficulty}`,
      onClear: () => onFiltersChange({ ...filters, difficulty: "" }),
    });
  }

  filters.cuisine.forEach((c) => {
    activeChips.push({
      key: `cuisine-${c}`,
      label: c.replaceAll("_", " "),
      onClear: () =>
        onFiltersChange({
          ...filters,
          cuisine: filters.cuisine.filter((x) => x !== c),
        }),
    });
  });

  filters.dietary.forEach((d) => {
    activeChips.push({
      key: `dietary-${d}`,
      label: d.replace("_", " "),
      onClear: () =>
        onFiltersChange({
          ...filters,
          dietary: filters.dietary.filter((x) => x !== d),
        }),
    });
  });

  if (filters.minTime !== undefined) {
    activeChips.push({
      key: "minTime",
      label: `Min: ${filters.minTime}m`,
      onClear: () => onFiltersChange({ ...filters, minTime: undefined }),
    });
  }

  if (filters.maxTime !== undefined) {
    activeChips.push({
      key: "maxTime",
      label: `Max: ${filters.maxTime}m`,
      onClear: () => onFiltersChange({ ...filters, maxTime: undefined }),
    });
  }

  return (
    <div id="browse-filter-bar" className="mb-8 font-sans">
      <div className="flex flex-wrap items-center gap-2">
        {TABS.map(({ id, label, Icon }) => (
          <Button
            key={id}
            variant="ghost"
            icon={<Icon size={16} />}
            aria-pressed={activeTab === id}
            className={
              activeTab === id ? "bg-caramel/10! text-caramel!" : undefined
            }
            onClick={() => onActiveTabChange(id)}
          >
            {label}
          </Button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          onQueryChange(draft);
        }}
        className="mt-4 flex w-full items-center gap-2 rounded-full border border-line bg-canvas p-2 shadow-xs transition-colors focus-within:border-caramel motion-reduce:transition-none"
      >
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="What recipe are you looking for?"
          type="search"
          aria-label="Search recipes"
          className="h-full min-w-0 flex-1 bg-transparent pl-4 text-sm text-ink placeholder:text-subtle focus:outline-none"
        />

        <Button
          type="submit"
          variant="primary"
          size="sm"
          className="p-3!"
          aria-label="Search"
        >
          <Search size={18} />
        </Button>
      </form>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {activeChips.length > 0 ? (
            <>
              {activeChips.map((chip) => (
                <div
                  key={chip.key}
                  className="inline-flex items-center gap-1.5 rounded-full border border-line bg-canvas py-1 pl-3 pr-1.5 text-xs text-muted"
                >
                  <span className="capitalize">{chip.label}</span>
                  <button
                    type="button"
                    onClick={chip.onClear}
                    aria-label={`Remove ${chip.label} filter`}
                    className="cursor-pointer rounded-full p-1 text-subtle transition-colors hover:bg-ink/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-caramel"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => {
                  setDraft("");
                  onFiltersChange({ ...EMPTY_FILTERS, q: "" });
                }}
                className="ml-1 cursor-pointer text-xs font-semibold text-caramel underline underline-offset-2 hover:text-mahogany"
              >
                Clear all
              </button>
            </>
          ) : (
            <span className="text-sm text-subtle">No active filters</span>
          )}
        </div>

        <Button
          variant="dark"
          size="sm"
          icon={<SlidersHorizontal size={18} />}
          onClick={onOpenFilters}
          className="ml-auto"
        >
          Filters
        </Button>
      </div>
    </div>
  );
}
