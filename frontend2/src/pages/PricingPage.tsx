import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, Diamond } from "lucide-react";
import { useAuth } from "../auth/useAuth";
import { ApiError, apiPost } from "../lib/api";
import { Button } from "../components/ui";

type PlanBilling = "monthly" | "annual";

export function PricingPage({ embedded = false }: { embedded?: boolean }) {
  const Heading = embedded ? "h2" : "h1";
  const [billing, setBilling] = useState<PlanBilling>("monthly");
  const [checkoutBusy, setCheckoutBusy] = useState<string | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const { user } = useAuth();
  const navigate = useNavigate();

  // Pricing values (in Ksh)
  const prices = {
    silver: billing === "monthly" ? 490 : 390,
    bronze: billing === "monthly" ? 990 : 790,
  };

  const handleSelectPlan = async (planName: string) => {
    setCheckoutError(null);
    if (planName === "free" || !user) {
      navigate(user ? "/recipes" : "/signup", { state: { plan: planName } });
      return;
    }

    const backendPlan = planName === "bronze" ? "creator_pro" : "premium";
    setCheckoutBusy(planName);
    try {
      const { data } = await apiPost<{ data: { checkout_url: string } }>(
        "/subscription/checkout",
        { plan: backendPlan },
      );
      if (data?.checkout_url) {
        window.location.assign(data.checkout_url);
        return;
      }
      setCheckoutError("Checkout session could not be started.");
    } catch (e) {
      setCheckoutError(
        e instanceof ApiError
          ? e.message
          : "Could not connect to billing right now. Please try again.",
      );
    } finally {
      setCheckoutBusy(null);
    }
  };

  return (
    <div className={`${embedded ? "" : "min-h-screen "}text-ink py-8 px-6 sm:px-8 lg:px-24 transition-colors duration-300 font-sans`}>
      <div className="mx-auto max-w-7xl">
        {/* Header Section */}
        <div className="text-center space-y-4 max-w-3xl mx-auto mb-12">
          <Heading className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink">
            We’ve got a plan that’s perfect for you
          </Heading>
          <p className="text-sm sm:text-base text-muted">
            Choose the right subscription to level up your culinary skills and
            organize your kitchen.
          </p>
        </div>

        {/* Billing Cycle Toggle */}
        <div className="flex justify-center mb-16">
          <div role="group" aria-label="Billing cycle" className="bg-surface p-1 rounded-full border border-line flex items-center shadow-xs">
            <button
              type="button"
              aria-pressed={billing === "monthly"}
              onClick={() => setBilling("monthly")}
              className={`px-6 py-2 rounded-full text-xs font-bold tracking-wide transition-all duration-200 cursor-pointer ${billing === "monthly"
                  ? "bg-canvas text-ink shadow-xs"
                  : "text-muted hover:text-ink"
                }`}
            >
              Monthly billing
            </button>
            <button
              type="button"
              aria-pressed={billing === "annual"}
              onClick={() => setBilling("annual")}
              className={`px-6 py-2 rounded-full text-xs font-bold tracking-wide transition-all duration-200 cursor-pointer ${billing === "annual"
                  ? "bg-canvas text-ink shadow-xs"
                  : "text-muted hover:text-ink"
                }`}
            >
              Annual billing
            </button>
          </div>
        </div>

        {checkoutError && (
          <p
            role="alert"
            className="mx-auto mb-8 max-w-xl rounded-2xl bg-red-500/10 px-4 py-3 text-center text-xs font-semibold text-red-600 dark:text-red-400"
          >
            {checkoutError}
          </p>
        )}

        {/* Pricing Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-10 max-w-6xl mx-auto items-stretch">
          {/* Card 1: Free Plan */}
          <div className="bg-canvas border border-line hover:border-caramel/30 rounded-3xl p-8 flex flex-col justify-between transition-colors duration-300 shadow-2xs hover:shadow-xs">
            <div className="space-y-6">
              <div>
                <h3 className="font-serif text-xl font-bold text-ink">
                  Free plan
                </h3>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="text-5xl font-extrabold tracking-tight text-ink">
                    0
                  </span>
                  <span className="text-sm font-semibold text-subtle">
                    Ksh
                  </span>
                  <span className="text-xs text-subtle ml-1">/ month</span>
                </div>
                <p className="text-xs text-muted mt-3 min-h-[32px]">
                  Explore standard recipes and basic cooking tools.
                </p>
              </div>

              <div className="space-y-2.5">
                <Button
                  variant="dark"
                  fullWidth
                  onClick={() => handleSelectPlan("free")}
                  className="py-2.5 rounded-full border-transparent! bg-caramel/10! hover:bg-caramel!"
                >
                  Get started
                </Button>
                <button
                  onClick={() => navigate("/")}
                  className="w-full text-xs text-muted hover:text-ink font-semibold py-2.5 rounded-full hover:bg-surface transition-colors cursor-pointer"
                >
                  Continue for free
                </button>
              </div>

              <hr className="border-line" />

              <div className="space-y-4">
                <p className="text-[10px] font-bold uppercase tracking-wider text-subtle">
                  Features
                </p>
                <ul className="space-y-3 text-xs text-muted">
                  <li className="flex items-start gap-2.5">
                    <Check
                      size={14}
                      className="text-caramel mt-0.5 shrink-0"
                    />
                    <span>Access standard recipe guides</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check
                      size={14}
                      className="text-caramel mt-0.5 shrink-0"
                    />
                    <span>Create and manage active shopping list</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check
                      size={14}
                      className="text-caramel mt-0.5 shrink-0"
                    />
                    <span>Save one customized list locally</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check
                      size={14}
                      className="text-caramel mt-0.5 shrink-0"
                    />
                    <span>Filter recipes by category</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* Card 2: Silver Plan (Premium Content) */}
          <div className="bg-espresso border border-caramel/30 rounded-3xl p-8 flex flex-col justify-between relative transform md:-translate-y-4 md:scale-103 shadow-lg z-10 transition-transform duration-300">
            <span className="absolute top-4 right-4 bg-caramel text-white text-[9px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider">
              Popular
            </span>

            <div className="space-y-6">
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="font-serif text-xl font-bold text-white">
                    Silver plan
                  </h3>
                  <Diamond size={12} className="text-caramel fill-caramel" />
                </div>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="text-5xl font-extrabold tracking-tight text-white">
                    {prices.silver}
                  </span>
                  <span className="text-sm font-semibold text-white/60">
                    Ksh
                  </span>
                  <span className="text-xs text-white/60 ml-1">/ month</span>
                </div>
                <p className="text-xs text-white/60 mt-3 min-h-[32px]">
                  Billed{" "}
                  {billing === "annual" ? "annually (save 20%)" : "monthly"}.
                  Unlock premium culinary creations.
                </p>
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  disabled={checkoutBusy !== null}
                  onClick={() => void handleSelectPlan("silver")}
                  className="w-full text-xs bg-caramel hover:bg-caramel/90 text-white font-bold py-2.5 rounded-full shadow-xs cursor-pointer transition-colors disabled:opacity-50"
                >
                  {checkoutBusy === "silver" ? "Opening checkout…" : "Get started"}
                </button>
                <button
                  onClick={() => navigate("/recipes")}
                  className="w-full text-xs text-white/80 hover:text-white font-semibold py-2.5 rounded-full bg-white/10 hover:bg-white/15 transition-colors cursor-pointer"
                >
                  Explore premium content
                </button>
              </div>

              <hr className="border-white/10" />

              <div className="space-y-4">
                <p className="text-[10px] font-bold uppercase tracking-wider text-white/60">
                  Everything in Free plan plus...
                </p>
                <ul className="space-y-3 text-xs text-white/80">
                  <li className="flex items-start gap-2.5">
                    <Check
                      size={14}
                      className="text-caramel mt-0.5 shrink-0"
                    />
                    <span>Premium Content</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check
                      size={14}
                      className="text-caramel mt-0.5 shrink-0"
                    />
                    <span>Premium Recipes</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check
                      size={14}
                      className="text-caramel mt-0.5 shrink-0"
                    />
                    <span>Premium Collections</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check
                      size={14}
                      className="text-caramel mt-0.5 shrink-0"
                    />
                    <span>Mini Cookbooks</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check
                      size={14}
                      className="text-caramel mt-0.5 shrink-0"
                    />
                    <span>Seasonal Collections</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check
                      size={14}
                      className="text-caramel mt-0.5 shrink-0"
                    />
                    <span>Premium Drinks</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check
                      size={14}
                      className="text-caramel mt-0.5 shrink-0"
                    />
                    <span>Sofia's Kitchen Exclusives</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check
                      size={14}
                      className="text-caramel mt-0.5 shrink-0"
                    />
                    <span>Premium Videos</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check
                      size={14}
                      className="text-caramel mt-0.5 shrink-0"
                    />
                    <span>Tutorials</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* Card 3: Bronze Plan (Premium Content + Tools) */}
          <div className="bg-canvas border border-line hover:border-caramel/30 rounded-3xl p-8 flex flex-col justify-between transition-colors duration-300 shadow-2xs hover:shadow-xs">
            <div className="space-y-6">
              <div>
                <h3 className="font-serif text-xl font-bold text-ink">
                  Bronze plan
                </h3>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="text-5xl font-extrabold tracking-tight text-ink">
                    {prices.bronze}
                  </span>
                  <span className="text-sm font-semibold text-subtle">
                    Ksh
                  </span>
                  <span className="text-xs text-subtle ml-1">/ month</span>
                </div>
                <p className="text-xs text-muted mt-3 min-h-[32px]">
                  Billed{" "}
                  {billing === "annual" ? "annually (save 20%)" : "monthly"}.
                  Total control over planners and AI tools.
                </p>
              </div>

              <div className="space-y-2.5">
                <Button
                  variant="dark"
                  fullWidth
                  disabled={checkoutBusy !== null}
                  onClick={() => void handleSelectPlan("bronze")}
                  className="py-2.5 rounded-full border-transparent! bg-caramel/10! hover:bg-caramel!"
                >
                  {checkoutBusy === "bronze" ? "Opening checkout…" : "Get started"}
                </Button>
                <button
                  onClick={() => navigate("/ai")}
                  className="w-full text-xs text-muted hover:text-ink font-semibold py-2.5 rounded-full hover:bg-surface transition-colors cursor-pointer"
                >
                  Test AI Assistant
                </button>
              </div>

              <hr className="border-line" />

              <div className="space-y-4">
                <p className="text-[10px] font-bold uppercase tracking-wider text-subtle">
                  Everything in Silver plan plus...
                </p>
                <ul className="space-y-3 text-xs text-muted">
                  <li className="flex items-start gap-2.5">
                    <Check
                      size={14}
                      className="text-caramel mt-0.5 shrink-0"
                    />
                    <span>Masterclasses</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check
                      size={14}
                      className="text-caramel mt-0.5 shrink-0"
                    />
                    <span>Academy when available</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check
                      size={14}
                      className="text-caramel mt-0.5 shrink-0"
                    />
                    <span>Premium Tools</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check
                      size={14}
                      className="text-caramel mt-0.5 shrink-0"
                    />
                    <span>Smart Meal Planner</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check
                      size={14}
                      className="text-caramel mt-0.5 shrink-0"
                    />
                    <span>Budget Meal Plans</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check
                      size={14}
                      className="text-caramel mt-0.5 shrink-0"
                    />
                    <span>Student Meal Plans</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check
                      size={14}
                      className="text-caramel mt-0.5 shrink-0"
                    />
                    <span>Meal Prep Plans</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check
                      size={14}
                      className="text-caramel mt-0.5 shrink-0"
                    />
                    <span>Family Meal Plans</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check
                      size={14}
                      className="text-caramel mt-0.5 shrink-0"
                    />
                    <span>Smart Shopping List</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check
                      size={14}
                      className="text-caramel mt-0.5 shrink-0"
                    />
                    <span>Budget Calculator</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check
                      size={14}
                      className="text-caramel mt-0.5 shrink-0"
                    />
                    <span>Portion Calculator</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check
                      size={14}
                      className="text-caramel mt-0.5 shrink-0"
                    />
                    <span>Leftover Planner</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
