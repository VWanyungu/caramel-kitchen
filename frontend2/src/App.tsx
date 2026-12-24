import { Navigate, Outlet, Route, Routes } from "react-router-dom";
import { RoleRoute } from "./auth/RoleRoute";
import { ProtectedRoute } from "./auth/ProtectedRoute";
import { Navbar } from "./components/Navbar";
import { BrowsePage } from "./pages/BrowsePage";
import { CreatorDashboardPage } from "./pages/CreatorDashboardPage";
import { LoginPage } from "./pages/LoginPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { RecipeDetailPage } from "./pages/RecipeDetailPage";
import { SignupPage } from "./pages/SignupPage";
import { ProfilePage } from "./pages/ProfilePage";
import { Footer } from "./components/Footer";
import { HomePage } from "./pages/Homepage";
import { PricingPage } from "./pages/PricingPage";
import { CollectionsPage } from "./pages/collections/CollectionsPage";
import { CollectionDetailPage } from "./pages/collections/CollectionDetailPage";
import { LearnWithSofiaPage } from "./pages/LearnWithSofiaPage";
import { SharedListPage } from "./pages/SharedListPage";
import { TasteSurveyPage } from "./pages/TasteSurveyPage";
import { CoursesPage } from "./pages/CoursesPage";
import { MealPlansPage } from "./pages/MealPlansPage";
import { AiChefPage } from "./pages/AiChefPage";
import { AdminPage } from "./pages/AdminPage";
import {
  ForgotPasswordPage,
  ResetPasswordPage,
  VerifyEmailPage,
} from "./pages/AccountRecoveryPages";

function AppShell() {
  return (
    <div className="min-h-screen bg-canvas transition-colors duration-300">
      <Navbar />
      <Outlet />
      <Footer />
    </div>
  );
}

function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/verify-email/:token" element={<VerifyEmailPage />} />
      {/* Paths used in backend emails */}
      <Route path="/auth/reset-password/:token" element={<ResetPasswordPage />} />
      <Route path="/auth/verify-email/:token" element={<VerifyEmailPage />} />

      <Route element={<AppShell />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/recipes" element={<BrowsePage />} />
        <Route path="/browse" element={<BrowsePage />} />
        <Route path="/recipes/:id" element={<RecipeDetailPage />} />
        <Route
          path="/shopping-list"
          element={<Navigate to="/profile?tab=shopping_list" replace />}
        />
        <Route
          path="/cart"
          element={<Navigate to="/profile?tab=shopping_list" replace />}
        />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/premium" element={<PricingPage />} />
        <Route path="/learn" element={<LearnWithSofiaPage />} />
        <Route path="/learn-with-sofia" element={<LearnWithSofiaPage />} />
        <Route path="/collections" element={<CollectionsPage />} />
        <Route path="/collections/:id" element={<CollectionDetailPage />} />
        <Route path="/shopping/shared/:token" element={<SharedListPage />} />
        <Route
          path="/taste-survey"
          element={
            <ProtectedRoute>
              <TasteSurveyPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/courses"
          element={
            <ProtectedRoute>
              <CoursesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/meal-plans"
          element={
            <ProtectedRoute>
              <MealPlansPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/ai"
          element={
            <ProtectedRoute>
              <AiChefPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedRoute>
              <AdminPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/creator"
          element={
            <RoleRoute>
              <CreatorDashboardPage />
            </RoleRoute>
          }
        />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default App;
