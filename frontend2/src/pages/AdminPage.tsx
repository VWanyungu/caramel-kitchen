import { Link } from "react-router-dom";
import { useAuth } from "../auth/useAuth";
import { SystemStats } from "../components/admin/SystemStats";
import { UserList } from "../components/admin/UserList";

export function AdminPage() {
  const { user } = useAuth();

  // UI gate only; the API enforces the admin role itself.
  if (user?.role !== "admin") {
    return (
      <main className="page text-center">
        <span className="eyebrow">403</span>
        <h1 className="page-title">Admins only</h1>
        <p className="mt-4 text-sm text-muted">Your account doesn’t have access to this page.</p>
        <Link to="/" className="mt-6 inline-block text-sm font-semibold text-caramel underline underline-offset-4">
          Back to home
        </Link>
      </main>
    );
  }

  return (
    <main className="page">
      <span className="eyebrow">Superadmin</span>
      <h1 className="page-title">Admin</h1>
      <div className="mt-10 space-y-8">
        <SystemStats />
        <UserList currentUserId={user.id} />
      </div>
    </main>
  );
}
