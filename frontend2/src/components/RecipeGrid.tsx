import type { RecipeCard as RecipeCardData } from "../features/browse/types";
import { RecipeCard } from "./RecipeCard";
import { Button } from "./ui";

interface RecipeGridProps {
  recipes: RecipeCardData[];
  status: "loading" | "success" | "error";
  hasMore: boolean;
  onLoadMore: () => void;
}

function SkeletonCard() {
  return (
    <div className="aspect-[2/3] animate-pulse rounded-2xl bg-taupe/20 motion-reduce:animate-none" />
  );
}

export function RecipeGrid({
  recipes,
  status,
  hasMore,
  onLoadMore,
}: RecipeGridProps) {
  if (status === "loading") {
    return (
      <div
        role="status"
        aria-label="Loading recipes"
        className="grid grid-cols-1 gap-8 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4"
      >
        {Array.from({ length: 10 }).map((_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    );
  }

  if (status === "error") {
    return (
      <p role="alert" className="py-16 text-center text-muted">
        Something went wrong loading recipes. Please try again.
      </p>
    );
  }

  if (recipes.length === 0) {
    return (
      <p className="py-16 text-center text-muted">
        No recipes match your search. Try a different term or clear a few
        filters.
      </p>
    );
  }

  return (
    <div>
      <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
        {recipes.map((recipe) => (
          <div key={recipe.id} className="reveal">
            <RecipeCard recipe={recipe} />
          </div>
        ))}
      </div>

      {hasMore && (
        <div className="mt-8 flex justify-center">
          <Button variant="outline" onClick={onLoadMore}>
            Load more
          </Button>
        </div>
      )}
    </div>
  );
}
