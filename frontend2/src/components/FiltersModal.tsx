import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button, Dropdown, DurationPicker } from "./ui";
import {
  EMPTY_FILTERS,
  type Difficulty,
  type RecipeFilters,
} from "../features/browse/types";

const CUISINES = [
  "Italian",
  "Mexican",
  "Indian",
  "Chinese",
  "Thai",
  "Japanese",
  "French",
  "Mediterranean",
  "American",
  "Kenyan",
];

const DIETARY_FLAGS = [
  "vegan",
  "vegetarian",
  "gluten_free",
  "dairy_free",
  "nut_free",
  "keto",
  "low_carb",
  "halal",
];

const DIFFICULTIES: Difficulty[] = ["beginner", "intermediate", "advanced"];

interface FiltersModalProps {
  open: boolean;
  onClose: () => void;
  categories: string[];
  filters: RecipeFilters;
  onApply: (filters: RecipeFilters) => void;
}

// Button's selected chip is hardcoded black, which vanishes in dark mode.
const chipClass = (selected: boolean) =>
  `capitalize ${selected ? "border-ink! bg-ink! text-canvas!" : ""}`;

const LEGEND =
  "mb-2 block text-xs font-semibold uppercase tracking-wider text-muted";

function toggleValue(list: string[], value: string): string[] {
  return list.includes(value)
    ? list.filter((v) => v !== value)
    : [...list, value];
}

export function FiltersModal({
  open,
  onClose,
  categories,
  filters,
  onApply,
}: FiltersModalProps) {
  const [draft, setDraft] = useState<RecipeFilters>(filters);

  useEffect(() => {
    const set = () => {
      if (open) setDraft(filters);
    };
    set();
  }, [open, filters]);

  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (open && !dialog?.open) dialog?.showModal();
    if (!open) dialog?.close();
  }, [open]);

  const categoryOptions = [
    { label: "Any category", value: "" },
    ...categories.map((c) => ({ label: c.replaceAll("_", " "), value: c })),
  ];

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      aria-labelledby="filters-title"
      className="m-auto mb-0 max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-line bg-canvas text-ink shadow-xl backdrop:bg-espresso/60 sm:mb-auto sm:rounded-3xl"
    >
      <div className="p-6">
        <div className="mb-6 flex items-center justify-between">
          <h2
            id="filters-title"
            className="font-display text-2xl font-bold text-ink"
          >
            Filter recipes
          </h2>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            aria-label="Close"
            className="p-2!"
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        <div className="space-y-6 font-sans">
          <div>
            <Dropdown
              label="Category"
              options={categoryOptions}
              value={draft.category}
              placeholder="Any category"
              fullWidth
              onChange={(val) => setDraft((d) => ({ ...d, category: val }))}
            />
          </div>

          <fieldset>
            <legend className={LEGEND}>Difficulty</legend>
            <div className="flex gap-2">
              {DIFFICULTIES.map((level) => {
                const isSelected = draft.difficulty === level;
                return (
                  <Button
                    key={level}
                    variant="chip"
                    size="sm"
                    isActive={isSelected}
                    aria-pressed={isSelected}
                    className={chipClass(isSelected)}
                    onClick={() =>
                      setDraft((d) => ({
                        ...d,
                        difficulty: isSelected ? "" : level,
                      }))
                    }
                  >
                    {level}
                  </Button>
                );
              })}
            </div>
          </fieldset>

          <fieldset>
            <legend className={LEGEND}>Cuisine</legend>
            <div className="flex flex-wrap gap-2">
              {CUISINES.map((cuisine) => {
                const isSelected = draft.cuisine.includes(cuisine);
                return (
                  <Button
                    key={cuisine}
                    variant="chip"
                    size="sm"
                    isActive={isSelected}
                    aria-pressed={isSelected}
                    className={chipClass(isSelected)}
                    onClick={() =>
                      setDraft((d) => ({
                        ...d,
                        cuisine: toggleValue(d.cuisine, cuisine),
                      }))
                    }
                  >
                    {cuisine}
                  </Button>
                );
              })}
            </div>
          </fieldset>

          <fieldset>
            <legend className={LEGEND}>Dietary</legend>
            <div className="flex flex-wrap gap-2">
              {DIETARY_FLAGS.map((flag) => {
                const isSelected = draft.dietary.includes(flag);
                return (
                  <Button
                    key={flag}
                    variant="chip"
                    size="sm"
                    isActive={isSelected}
                    aria-pressed={isSelected}
                    className={chipClass(isSelected)}
                    onClick={() =>
                      setDraft((d) => ({
                        ...d,
                        dietary: toggleValue(d.dietary, flag),
                      }))
                    }
                  >
                    {flag.replace("_", " ")}
                  </Button>
                );
              })}
            </div>
          </fieldset>

          <div>
            <DurationPicker
              title="Total time"
              options={[30, 60, 90, 120]}
              value={draft.maxTime}
              onChange={(val) => setDraft((d) => ({ ...d, maxTime: val }))}
              caption=""
            />
          </div>
        </div>

        <div className="mt-8 flex gap-3">
          <Button
            variant="outline"
            fullWidth
            onClick={() => setDraft((d) => ({ ...EMPTY_FILTERS, q: d.q }))}
          >
            Clear all
          </Button>
          <Button
            variant="primary"
            fullWidth
            onClick={() => {
              onApply(draft);
              onClose();
            }}
          >
            Apply filters
          </Button>
        </div>
      </div>
    </dialog>
  );
}
