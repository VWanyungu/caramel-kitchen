import { Info } from "lucide-react";

interface AllergenAlertProps {
  allergens?: string[];
  title?: string;
  message?: string;
  className?: string;
}

export function AllergenAlert({
  allergens,
  title,
  message,
  className = "",
}: AllergenAlertProps) {
  const computedTitle =
    title ||
    (allergens && allergens.length > 0
      ? `Allergen Advisory: Contains ${allergens.map((a) => a.replace("_", " ")).join(", ")}`
      : "Allergen Advisory");

  const computedMessage =
    message ||
    (allergens && allergens.length > 0
      ? "Please verify all ingredients and cross-contamination warnings before cooking or serving."
      : "This recipe may contain common allergens such as dairy, gluten, nuts, or soy. Review ingredient details before preparation.");

  return (
    <div
      className={`flex items-start gap-3.5 rounded-2xl bg-surface px-5 py-4 text-left font-sans ${className}`}
    >
      <Info aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-caramel" />
      <div className="space-y-0.5">
        <h2 className="text-sm font-semibold tracking-tight text-ink">
          {computedTitle}
        </h2>
        <p className="text-sm text-muted leading-relaxed">{computedMessage}</p>
      </div>
    </div>
  );
}
