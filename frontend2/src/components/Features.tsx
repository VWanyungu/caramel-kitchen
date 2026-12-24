import { Link } from "react-router-dom";
import { usePremiumModal } from "../context/PremiumModalContext";
import { ClipboardList, Apple, Bookmark, Calendar, ArrowRight } from "lucide-react";

export function Features() {
  const { openPremiumModal, isPremium } = usePremiumModal();
  const featureItems = [
    {
      id: "shopping-list",
      badge: "Organized Shopping",
      title: "Save Hours with Smart Shopping Lists",
      description: "Consolidate ingredients from your chosen recipes into a single, organized list. Grouped automatically by supermarket aisle to make your shopping trips efficient and stress-free.",
      linkText: "Create a list",
      linkUrl: "/shopping-list",
      icon: ClipboardList,
      svgDecor: (
        <svg className="text-caramel absolute right-0 bottom-0 w-44 h-44 opacity-25 dark:opacity-15 pointer-events-none transition-transform duration-500 group-hover:scale-105" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="50" y="20" width="30" height="30" rx="8" transform="rotate(45 50 20)" fill="url(#orange-grad)" />
          <rect x="75" y="45" width="24" height="24" rx="6" transform="rotate(45 75 45)" fill="url(#orange-grad)" />
          <rect x="25" y="45" width="24" height="24" rx="6" transform="rotate(45 25 45)" fill="url(#orange-grad)" />
          <rect x="50" y="70" width="30" height="30" rx="8" transform="rotate(45 50 70)" fill="url(#orange-grad)" />
          <defs>
            <linearGradient id="orange-grad" x1="50" y1="20" x2="50" y2="100" gradientUnits="userSpaceOnUse">
              <stop stopColor="currentColor" />
              <stop offset="1" stopColor="currentColor" stopOpacity="0.2" />
            </linearGradient>
          </defs>
        </svg>
      )
    },
    {
      id: "nutrition",
      badge: "Nutritional Insights",
      title: "Know Exactly What You Eat",
      description: "Track calories, macro splits, and allergen flags for every recipe. Serving sizes scale automatically so you can cook exactly what fits your dietary targets.",
      linkText: "Explore healthy options",
      linkUrl: "/browse",
      icon: Apple,
      svgDecor: (
        <svg className="text-caramel absolute right-0 bottom-0 w-44 h-44 opacity-25 dark:opacity-15 pointer-events-none transition-transform duration-500 group-hover:scale-105" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="75" cy="75" r="40" stroke="url(#blue-grad)" strokeWidth="6" />
          <circle cx="75" cy="75" r="28" stroke="url(#blue-grad)" strokeWidth="4" strokeDasharray="4 4" />
          <circle cx="75" cy="75" r="16" fill="url(#blue-grad)" />
          <defs>
            <linearGradient id="blue-grad" x1="35" y1="35" x2="75" y2="115" gradientUnits="userSpaceOnUse">
              <stop stopColor="currentColor" />
              <stop offset="1" stopColor="currentColor" stopOpacity="0.1" />
            </linearGradient>
          </defs>
        </svg>
      )
    },
    {
      id: "save-recipes",
      badge: "Digital Cookbook",
      title: "Collect Your Favorite Recipes",
      description: "Build your personal library of culinary creations. Save expert chef guides, add your own customizations, tag recipes, and search your collection in seconds.",
      linkText: "Browse recipes",
      linkUrl: "/browse",
      icon: Bookmark,
      svgDecor: (
        <svg className="text-caramel absolute right-0 bottom-0 w-44 h-44 opacity-25 dark:opacity-15 pointer-events-none transition-transform duration-500 group-hover:scale-105" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M40 90C40 62.3858 62.3858 40 90 40" stroke="url(#purple-grad)" strokeWidth="8" strokeLinecap="round" />
          <path d="M60 90C60 73.4315 73.4315 60 90 60" stroke="url(#purple-grad)" strokeWidth="5" strokeLinecap="round" />
          <path d="M80 90C80 84.4772 84.4772 80 90 80" stroke="url(#purple-grad)" strokeWidth="2" strokeLinecap="round" />
          <defs>
            <linearGradient id="purple-grad" x1="40" y1="40" x2="90" y2="90" gradientUnits="userSpaceOnUse">
              <stop stopColor="currentColor" />
              <stop offset="1" stopColor="currentColor" stopOpacity="0.1" />
            </linearGradient>
          </defs>
        </svg>
      )
    },
    {
      id: "meal-plans",
      badge: "Meal Planner",
      title: "Plan Your Week with Precision",
      description: "Draft custom weekly meal plans that adapt to your serving requirements and calorie goals. Balance your diet, coordinate prep times, and make healthy eating simple.",
      linkText: "Start planning",
      linkUrl: "/meal-plans",
      icon: Calendar,
      svgDecor: (
        <svg className="text-caramel absolute right-0 bottom-0 w-44 h-44 opacity-25 dark:opacity-15 pointer-events-none transition-transform duration-500 group-hover:scale-105" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M50 15L85 50L50 85L15 50Z" stroke="url(#green-grad)" strokeWidth="6" strokeLinejoin="round" />
          <path d="M50 32L68 50L50 68L32 50Z" stroke="url(#green-grad)" strokeWidth="3" strokeLinejoin="round" strokeDasharray="3 3" />
          <circle cx="50" cy="50" r="6" fill="url(#green-grad)" />
          <defs>
            <linearGradient id="green-grad" x1="15" y1="15" x2="85" y2="85" gradientUnits="userSpaceOnUse">
              <stop stopColor="currentColor" />
              <stop offset="1" stopColor="currentColor" stopOpacity="0.1" />
            </linearGradient>
          </defs>
        </svg>
      )
    }
  ];

  return (
    <section className="py-16 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
        <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink">
          Supercharge Your Culinary Routine
        </h2>
        <p className="text-sm sm:text-base text-muted">
          Everything you need to plan meals, cook smart, track nutrition, and keep your kitchen running seamlessly.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-6xl mx-auto">
        {featureItems.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.id}
              className={`group relative overflow-hidden rounded-3xl border border-line bg-surface p-8 sm:p-10 flex flex-col justify-between min-h-[300px] sm:min-h-[320px] transition-all duration-300 hover:-translate-y-1 motion-reduce:hover:translate-y-0 hover:shadow-md`}
            >
              {/* Decorative shapes background */}
              {item.svgDecor}

              {/* Card Content */}
              <div className="space-y-6 relative z-10">
                {/* Header Badge */}
                <div className="flex">
                  <div className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-bold tracking-wide uppercase shadow-2xs text-caramel bg-canvas`}>
                    <Icon size={12} className="shrink-0" />
                    {item.badge}
                  </div>
                </div>

                {/* Text section */}
                <div className="space-y-3">
                  <h3 className="font-serif text-xl sm:text-2xl font-bold tracking-tight text-ink leading-tight">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-muted leading-relaxed max-w-[90%]">
                    {item.description}
                  </p>
                </div>
              </div>

              {/* Footer CTA link */}
              <div className="pt-6 relative z-10">
                <Link
                  to={item.linkUrl}
                  onClick={(e) => {
                    if (item.id !== "meal-plans" || isPremium) return;
                    e.preventDefault();
                    openPremiumModal({ featureName: "Weekly Meal Planner" });
                  }}
                  className={`inline-flex items-center gap-1 text-xs sm:text-sm font-bold tracking-wide transition-all border-b pb-0.5 text-caramel border-caramel/20 hover:border-caramel`}
                >
                  {item.linkText}
                  <ArrowRight
                    size={14}
                    className={`transition-transform duration-200 group-hover:translate-x-1`}
                  />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
