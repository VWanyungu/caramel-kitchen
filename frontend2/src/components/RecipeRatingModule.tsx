import { Star } from "lucide-react";
import { useState } from "react";
import { apiPost, ApiError } from "../lib/api";

interface RecipeRatingModuleProps {
  recipeId?: string;
  avgRating?: number | string | null;
  ratingCount?: number;
  onRate?: (rating: number) => void;
}

export function RecipeRatingModule({
  recipeId,
  avgRating = 0,
  ratingCount = 0,
  onRate,
}: RecipeRatingModuleProps) {
  const numericAvgRating = Number(avgRating ?? 0);
  const [userRating, setUserRating] = useState<number | null>(null);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(
    null,
  );

  const handleSelectRating = async (stars: number) => {
    if (pending || !recipeId) return;
    setPending(true);
    setStatus(null);
    try {
      await apiPost(`/recipes/${recipeId}/rate`, { rating: stars });
      setUserRating(stars);
      setStatus({
        ok: true,
        text: `Thank you! You rated this recipe ${stars} star${stars > 1 ? "s" : ""}.`,
      });
      onRate?.(stars);
    } catch (e) {
      setStatus({
        ok: false,
        text:
          e instanceof ApiError && e.status === 401
            ? "Sign in to rate this recipe."
            : "Your rating was not saved. Please try again.",
      });
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="card font-sans text-center space-y-5">
      <h2 className="font-display text-lg font-semibold text-ink">
        Customer reviews
      </h2>

      {ratingCount > 0 ? (
        <div className="space-y-2">
          <div
            aria-hidden
            className="flex items-center justify-center gap-1 text-butter"
          >
            {[0, 1, 2, 3, 4].map((i) => (
              <span key={i} className="relative inline-block">
                <Star size={17} className="text-subtle/40" />
                <span
                  className="absolute inset-y-0 left-0 overflow-hidden"
                  style={{
                    width: `${Math.max(0, Math.min(1, numericAvgRating - i)) * 100}%`,
                  }}
                >
                  <Star size={17} className="fill-current" />
                </span>
              </span>
            ))}
          </div>
          <p className="text-sm font-bold text-ink">
            {Number.isFinite(numericAvgRating) ? numericAvgRating.toFixed(1) : "0.0"} out of 5
          </p>
          <p className="text-xs text-subtle">{ratingCount} customer ratings</p>
        </div>
      ) : (
        <p className="text-sm text-muted">No ratings yet.</p>
      )}

      <fieldset disabled={pending} className="space-y-2.5">
        <legend className="mx-auto mb-2.5 text-xs font-bold uppercase tracking-wider text-ink">
          Rate this recipe
        </legend>
        <div
          className="flex items-center justify-center gap-1.5"
          onMouseLeave={() => setHoverRating(null)}
        >
          {[1, 2, 3, 4, 5].map((starValue) => {
            const isFilled = starValue <= (hoverRating ?? userRating ?? 0);
            return (
              <button
                key={starValue}
                type="button"
                onClick={() => handleSelectRating(starValue)}
                onMouseEnter={() => setHoverRating(starValue)}
                className="rounded-full p-1 cursor-pointer transition-transform hover:scale-110 motion-reduce:transform-none focus-visible:outline-2 focus-visible:outline-caramel disabled:cursor-wait disabled:opacity-50"
                aria-label={`Rate ${starValue} star${starValue > 1 ? "s" : ""}`}
                aria-pressed={userRating === starValue}
              >
                <Star
                  size={22}
                  className={
                    isFilled ? "text-butter fill-butter" : "text-subtle/60"
                  }
                />
              </button>
            );
          })}
        </div>
      </fieldset>

      <p
        role="status"
        className={`text-sm ${status?.ok === false ? "text-red-600" : "text-muted"}`}
      >
        {status?.text}
      </p>
    </div>
  );
}
