import {
  Compass,
  Moon,
  Plus,
  Sparkles,
  ChefHat,
  Sun,
  User,
  ClipboardList,
  Search,
  X,
  Diamond,
  ChevronDown,
  Utensils,
  Layers,
  Shield,
} from "lucide-react";
import { useEffect, useState } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { useAuth } from "../auth/useAuth";
import { usePremiumModal } from "../context/PremiumModalContext";
import { Button } from "./ui";

export function Navbar() {
  const { status, user, isCreator, logout } = useAuth();
  const { openPremiumModal, isPremium } = usePremiumModal();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const qParam = searchParams.get("q") || "";

  // Navbar search state
  const [searchVal, setSearchVal] = useState(qParam);
  const [isScrolledPastFilter, setIsScrolledPastFilter] = useState(false);

  // Sync searchVal with URL search param
  useEffect(() => {
    const set = () => {
      setSearchVal(qParam);
    };
    set();
  }, [qParam]);

  // Monitor whether user has scrolled past filter bar on browse page
  useEffect(() => {
    if (pathname !== "/browse") {
      const set = () => {
        setIsScrolledPastFilter(false);
      };
      set();
      return;
    }

    const checkVisibility = () => {
      const el = document.getElementById("browse-filter-bar");
      if (el) {
        const rect = el.getBoundingClientRect();
        // Sticky header height is ~70px. When the bottom of the filter bar passes above it:
        setIsScrolledPastFilter(rect.bottom <= 70);
      } else {
        setIsScrolledPastFilter(false);
      }
    };

    window.addEventListener("scroll", checkVisibility, { passive: true });
    checkVisibility();

    return () => {
      window.removeEventListener("scroll", checkVisibility);
    };
  }, [pathname]);

  const showNavbarSearch = pathname !== "/browse" || isScrolledPastFilter;

  const handleSearchChange = (val: string) => {
    setSearchVal(val);
    if (pathname === "/browse") {
      setSearchParams((prev) => {
        if (val) {
          prev.set("q", val);
        } else {
          prev.delete("q");
        }
        return prev;
      });
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pathname !== "/browse") {
      navigate(`/browse?q=${encodeURIComponent(searchVal)}`);
    }
  };

  // Theme state
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    if (typeof window !== "undefined") {
      const savedTheme = localStorage.getItem("theme");
      if (savedTheme === "dark" || savedTheme === "light") {
        return savedTheme;
      }
      return window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light";
    }
    return "light";
  });

  useEffect(() => {
    if (theme === "dark") {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === "light" ? "dark" : "light"));
  };

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const isAuthenticated = status === "authenticated";

  const isHomeActive = pathname === "/";
  const isDiscoverActive = pathname === "/browse";
  const isShoppingListActive =
    pathname === "/shopping-list" || pathname === "/cart";
  const isMealPlansActive = pathname === "/meal-plans";
  const isAiActive = pathname === "/ai";
  // const isProfileActive = pathname === "/profile";

  return (
    <header className="dark:border-line bg-canvas sticky top-0 z-29 transition-colors duration-300">
      <nav className="mx-auto flex flex-wrap xl:flex-nowrap items-center justify-between px-4 md:px-8 2xl:px-16 py-4 gap-3 md:gap-4">
        {/* Left Side Logo */}
        <div className="flex-1 flex justify-start items-center gap-4">
          <Link
            to="/"
            className="font-display text-2xl italic text-ink transition-colors shrink-0"
          >
            Caramel Kitchen
          </Link>

          {/* Navbar Search Bar */}
          {showNavbarSearch && (
            <form
              onSubmit={handleSearchSubmit}
              className="hidden xl:flex shrink-0 items-center bg-surface border border-line rounded-full pl-6 pr-1 py-1 w-56 2xl:w-72 gap-1 transition-all duration-200 focus-within:bg-canvas focus-within:border-caramel/30"
            >
              <input
                type="text"
                placeholder="What are you looking for?"
                value={searchVal}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="w-full text-xs bg-transparent border-none text-ink focus:outline-none placeholder:text-subtle"
              />

              {searchVal && (
                <button
                  type="button"
                  onClick={() => handleSearchChange("")}
                  className="text-subtle hover:text-ink transition-colors cursor-pointer flex items-center pr-1"
                >
                  <X size={12} />
                </button>
              )}

              {/* Selector Option */}
              <div className="flex items-center gap-1 shrink-0 text-xs font-semibold text-muted pr-2 border-r border-line select-none">
                <span>Recipes</span>
                <ChevronDown size={12} className="text-subtle" />
              </div>

              {/* Search Button */}
              <button
                type="submit"
                className="flex items-center justify-center bg-caramel hover:bg-caramel/90 text-white p-2 rounded-full cursor-pointer shadow-xs transition-colors shrink-0"
                aria-label="Search"
              >
                <Search size={14} />
              </button>
            </form>
          )}
        </div>

        {/* Center Nav Options (Discover, Cart, Profile, Mode Toggle) */}
        <div className="order-last flex w-full justify-center xl:order-none xl:w-auto">
        <div className="flex items-center gap-1 bg-surface p-1 rounded-full border border-line shadow-xs transition-colors duration-300">
          <Link
            to="/"
            aria-label="Home"
            title="Home"
            className={`flex items-center gap-2 px-3 md:px-4 py-1.5 rounded-full text-xs font-semibold tracking-wide transition-all duration-200 ${
              isHomeActive
                ? "bg-canvas text-caramel shadow-xs"
                : "text-muted hover:text-ink"
            }`}
          >
            <ChefHat size={15} />
            <span className="hidden min-[1700px]:inline whitespace-nowrap">Home</span>
          </Link>

          <Link
            to="/browse"
            aria-label="Discover"
            title="Discover"
            className={`flex items-center gap-2 px-3 md:px-4 py-1.5 rounded-full text-xs font-semibold tracking-wide transition-all duration-200 ${
              isDiscoverActive
                ? "bg-canvas text-caramel shadow-xs"
                : "text-muted hover:text-ink"
            }`}
          >
            <Compass size={15} />
            <span className="hidden min-[1700px]:inline whitespace-nowrap">Discover</span>
          </Link>

          <Link
            to="/shopping-list"
            aria-label="Shopping List"
            title="Shopping List"
            className={`flex items-center gap-2 px-3 md:px-4 py-1.5 rounded-full text-xs font-semibold tracking-wide transition-all duration-200 ${
              isShoppingListActive
                ? "bg-canvas text-caramel shadow-xs"
                : "text-muted hover:text-ink"
            }`}
          >
            <ClipboardList size={15} />
            <span className="hidden min-[1700px]:inline whitespace-nowrap">Shopping List</span>
          </Link>

          <Link
            to="/meal-plans"
            aria-label="Meal Plans"
            title="Meal Plans"
            onClick={(e) => {
              if (!isPremium) {
                e.preventDefault();
                openPremiumModal({
                  featureName: "Weekly Meal Planner",
                  featureDescription:
                    "Meal planning, macro balancing, and automated schedule generation are available exclusively on Caramel Bronze and Silver plans.",
                });
              }
            }}
            className={`relative flex items-center gap-2 px-3 md:px-4 py-1.5 rounded-full text-xs font-semibold tracking-wide transition-all duration-200 ${
              isMealPlansActive
                ? "bg-canvas text-caramel shadow-xs"
                : "text-muted hover:text-ink"
            }`}
          >
            <Utensils size={15} />
            <span className="hidden min-[1700px]:inline whitespace-nowrap">Meal Plans</span>
            <Diamond
              size={8}
              className="absolute top-0.5 right-1.5 text-caramel fill-caramel"
            />
          </Link>

          <Link
            to="/ai"
            aria-label="AI"
            title="AI"
            onClick={(e) => {
              if (!isPremium) {
                e.preventDefault();
                openPremiumModal({
                  featureName: "Caramel AI Chef",
                  featureDescription:
                    "Ask questions, swap ingredients, and get customized step-by-step guidance tailored to your kitchen using Caramel AI.",
                });
              }
            }}
            className={`relative flex items-center gap-2 px-3 md:px-4 py-1.5 rounded-full text-xs font-semibold tracking-wide transition-all duration-200 ${
              isAiActive
                ? "bg-canvas text-caramel shadow-xs"
                : "text-muted hover:text-ink"
            }`}
          >
            <Sparkles size={15} />
            <span className="hidden min-[1700px]:inline whitespace-nowrap">AI</span>
            <Diamond
              size={8}
              className="absolute top-0.5 right-1.5 text-caramel fill-caramel"
            />
          </Link>

          <Link
            to="/courses"
            aria-label="Courses"
            title="Courses"
            className={`flex items-center gap-2 px-3 md:px-4 py-1.5 rounded-full text-xs font-semibold tracking-wide transition-all duration-200 ${
              pathname === "/courses"
                ? "bg-canvas text-caramel shadow-xs"
                : "text-muted hover:text-ink"
            }`}
          >
            <Layers size={15} />
            <span className="hidden min-[1700px]:inline whitespace-nowrap">Courses</span>
          </Link>

          <div className="h-4 w-px bg-line mx-1" />

          <button
            onClick={toggleTheme}
            className="p-1.5 rounded-full text-muted hover:bg-canvas hover:text-caramel hover:shadow-xs transition-all duration-200 cursor-pointer"
            aria-label="Toggle dark/light mode"
          >
            {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
          </button>
        </div>
        </div>

        {/* Right Side Actions */}
        <div className="flex-1 flex justify-end items-center gap-3 font-sans text-sm whitespace-nowrap">
          {/* Upgrade to Premium CTA */}
          <Link to="/premium" className="hidden sm:inline-block">
            <button className="bg-caramel hover:bg-caramel/90 text-white font-semibold text-xs px-4 py-1.5 rounded-full flex items-center gap-1.5 cursor-pointer shadow-xs transition-all duration-150">
              <Diamond size={11} className="fill-white" />
              <span>Go Premium</span>
            </button>
          </Link>

          {isAuthenticated ? (
            <>
              {isCreator && (
                <Link to="/creator" className="hidden sm:inline-block">
                  <Button variant="dark" size="sm" icon={<Plus size={16} />}>
                    Create New
                  </Button>
                </Link>
              )}

              {user?.role === "admin" && (
                <Link to="/admin" aria-label="Admin" title="Admin" className="text-muted hover:text-caramel transition-colors">
                  <Shield size={16} />
                </Link>
              )}

              <Button variant="dark" size="sm" onClick={handleLogout}>
                Log out
              </Button>

              <Link
                to="/profile"
                className="relative flex items-center justify-center mx-1 cursor-pointer transition-transform hover:scale-105"
                title={`${user?.name || "User"} (View Profile)`}
              >
                <div className="rounded-full ring-1 ring-caramel flex items-center justify-center">
                  {user?.avatar_url ? (
                    <img
                      src={user.avatar_url}
                      alt={user.name}
                      className="h-8 w-8 rounded-full object-cover"
                    />
                  ) : (
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-caramel/15 dark:bg-caramel/30 font-sans text-xs font-bold text-caramel uppercase">
                      {user?.name ? user.name.charAt(0) : <User size={16} />}
                    </div>
                  )}
                </div>
                <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-caramel ring-2 ring-canvas" />
              </Link>
            </>
          ) : (
            <>
              <Link to="/login">
                <Button variant="dark" size="sm">
                  Log in
                </Button>
              </Link>

              <Link to="/signup">
                <Button variant="dark" size="sm">
                  Sign up
                </Button>
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
