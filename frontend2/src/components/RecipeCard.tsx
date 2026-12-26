import { Bookmark, Clock, Star, Banknote } from "lucide-react";
import { useState, type MouseEvent } from "react";
import { Link } from "react-router-dom";
import { apiPost } from "../lib/api";
import type { RecipeCard as RecipeCardData } from "../features/browse/types";
import { usePremiumModal } from "../context/PremiumModalContext";

export function RecipeCard({ recipe }: { recipe: RecipeCardData }) {
  const [saved, setSaved] = useState(false);
  const [pending, setPending] = useState(false);
  const { openPremiumModal, isPremium } = usePremiumModal();

  const isSpecial = Boolean(recipe.is_special || recipe.is_premium);
  const rating = Number(recipe.avg_rating ?? 0);
  const rawCost = recipe.cost ?? recipe.estimated_cost;
  const hasCost = rawCost !== null && rawCost !== undefined && rawCost !== "";

  const handleToggleSave = async (e: MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (pending) return;

    if (saved) {
      setSaved(false);
      return;
    }

    setSaved(true);
    setPending(true);
    try {
      await apiPost(`/recipes/${recipe.id}/save`);
    } catch {
      setSaved(false);
    } finally {
      setPending(false);
    }
  };

  const handleCardClick = (e: MouseEvent) => {
    if ((isSpecial || recipe.is_locked) && !isPremium) {
      e.preventDefault();
      openPremiumModal({
        featureName: "Exclusive Pro Recipe",
        featureDescription: `"${recipe.title}" is a special culinary creation available exclusively to Caramel Silver & Bronze plan members.`,
      });
    }
  };

  return (
    <div className="group relative">
      <Link
        to={`/recipes/${recipe.id}`}
        onClick={handleCardClick}
        className="block rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-caramel"
      >
        <div className="relative aspect-[2/3] overflow-hidden rounded-2xl bg-taupe/20 shadow-md">
          <div
            className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
            style={
              recipe.thumbnail_url
                ? { backgroundImage: `url(${recipe.thumbnail_url})` }
                : undefined
            }
          />
        </div>

        <div className="mt-3">
          <h3
            className="line-clamp-2 max-w-[30ch] text-sm font-semibold leading-tight text-ink transition-colors group-hover:text-caramel"
            title={recipe.title}
          >
            {recipe.title}
          </h3>
          <div className="mt-2 flex items-center justify-between gap-3 text-xs text-muted">
            <div className="flex items-center gap-2">
              <span className="flex items-center gap-1">
                <Star className="h-3.5 w-3.5 fill-butter text-butter" />
                {Number.isFinite(rating) ? rating.toFixed(1) : "0.0"}
              </span>
              {hasCost ? (
                <span className="flex items-center gap-1">
                  <Banknote className="h-3.5 w-3.5" />
                  {Number(rawCost)} Ksh
                </span>
              ) : (
                <span className="flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  {recipe.total_time_mins ?? 0} min
                </span>
              )}
            </div>

            {isSpecial && (
              <span className="rounded-full bg-caramel px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                PRO
              </span>
            )}
          </div>
        </div>
      </Link>

      <button
        type="button"
        onClick={handleToggleSave}
        aria-pressed={saved}
        aria-label={`Save ${recipe.title}`}
        className="absolute right-4 top-4 cursor-pointer rounded-full bg-espresso/40 p-2 backdrop-blur-sm transition-colors hover:bg-espresso/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-butter motion-reduce:transition-none"
      >
        <Bookmark
          className={`h-4 w-4 ${saved ? "fill-butter text-butter" : "fill-transparent text-white"}`}
        />
      </button>
    </div>
  );
}
