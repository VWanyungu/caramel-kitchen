import { X, Diamond, Check, Sparkles, ArrowRight } from "lucide-react";
import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "./ui";

export interface PremiumModalProps {
  open: boolean;
  onClose: () => void;
  featureName?: string;
  featureDescription?: string;
}

export function PremiumModal({
  open,
  onClose,
  featureName = "Premium Feature",
  featureDescription = "This feature is exclusively available to Caramel Silver and Bronze plan members.",
}: PremiumModalProps) {
  const navigate = useNavigate();

  const dialogRef = useRef<HTMLDialogElement>(null);

  // showModal() gives focus trapping, Escape and focus restore natively.
  useEffect(() => {
    if (open) dialogRef.current?.showModal();
  }, [open]);

  if (!open) return null;

  const handleUpgradeClick = () => {
    onClose();
    navigate("/premium");
  };

  const perks = [
    "Unlimited access to exclusive Pro & creator recipes",
    "Personalized weekly meal plan builder with calorie targeting",
    "Caramel AI cooking assistant & smart substitutions",
    "Save unlimited custom shopping lists & local pantry sync",
  ];

  return (
    <dialog
      ref={dialogRef}
      aria-label={featureName}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="mx-auto mb-0 mt-auto max-h-[90vh] w-full max-w-full overflow-y-auto rounded-t-3xl bg-canvas p-0 font-sans text-ink shadow-xl backdrop:bg-espresso/60 backdrop:backdrop-blur-xs sm:my-auto sm:max-w-lg sm:rounded-3xl dark:bg-surface"
    >
      <div className="p-6 sm:p-8">
        <div className="mb-6 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-caramel/10 text-caramel rounded-xl flex items-center justify-center">
              <Diamond className="h-5 w-5 fill-caramel" />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-caramel">
                Unlock with Premium
              </span>
              <h2 className="font-display text-xl sm:text-2xl text-ink font-bold leading-tight">
                {featureName}
              </h2>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            aria-label="Close"
            className="p-2! rounded-full"
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        <div className="space-y-6">
          <p className="text-sm text-muted leading-relaxed">
            {featureDescription}
          </p>

          <div className="bg-caramel/10 rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-bold text-ink uppercase tracking-wide">
              <Sparkles size={14} className="text-caramel" />
              <span>What's included in Caramel Premium:</span>
            </div>
            <ul className="space-y-2.5 text-xs text-muted">
              {perks.map((perk) => (
                <li key={perk} className="flex items-start gap-2.5">
                  <Check size={14} className="text-caramel mt-0.5 shrink-0" />
                  <span>{perk}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2 pt-2">
            <Button
              variant="primary"
              fullWidth
              size="lg"
              onClick={handleUpgradeClick}
              icon={<ArrowRight size={16} />}
              iconPosition="right"
            >
              View Plans & Pricing
            </Button>
            <Button variant="ghost" fullWidth onClick={onClose}>
              Maybe later
            </Button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
