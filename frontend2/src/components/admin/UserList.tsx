import { useState } from "react";
import { apiDelete, apiPut } from "../../lib/api";
import type { UserRole } from "../../auth/types";
import { Button } from "../ui";
import { ConfirmDialog } from "./ConfirmDialog";
import { LoadState } from "./LoadState";
import { errorText, useLoad } from "./useLoad";

interface AdminUser {
  id: string;
  email: string;
  name: string | null;
  role: UserRole;
  subscription_tier: string;
  deactivated_at: string | null;
}

// role set: change role; no role: deactivate.
type Pending = { user: AdminUser; role?: UserRole };

export function UserList({ currentUserId }: { currentUserId: string }) {
  // shortcut: the endpoint returns every user unpaginated, add paging when it does.
  const { data: users, error, retry, setData } = useLoad<AdminUser[]>("/superadmin/users");
  const [pending, setPending] = useState<Pending | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string>();

  const open = (next: Pending | null) => {
    setActionError(undefined);
    setPending(next);
  };

  const confirm = async () => {
    if (!pending) return;
    const { user, role } = pending;
    setBusy(true);
    setActionError(undefined);
    try {
      if (role) await apiPut(`/superadmin/users/${user.id}/role`, { role });
      else await apiDelete(`/superadmin/users/${user.id}`);
      const patch = role ? { role } : { deactivated_at: new Date().toISOString() };
      setData((list) => list.map((u) => (u.id === user.id ? { ...u, ...patch } : u)));
      setPending(null);
    } catch (e) {
      setActionError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-labelledby="users-heading" className="card">
      <h2 id="users-heading" className="font-display text-2xl font-bold text-ink">
        Users
      </h2>
      {!users ? (
        <LoadState error={error} onRetry={retry} />
      ) : users.length === 0 ? (
        <p className="mt-6 text-sm text-muted">No users yet.</p>
      ) : (
        <ul className="mt-4 divide-y divide-line">
          {users.map((user) => {
            const self = user.id === currentUserId;
            return (
              <li key={user.id} className="flex flex-col gap-3 py-4 md:flex-row md:items-center">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-ink">
                    {user.name || user.email}
                    {self && <span className="font-normal text-subtle"> (you)</span>}
                  </p>
                  <p className="truncate text-xs text-muted">
                    {user.email} · {user.subscription_tier}
                    {user.deactivated_at && " · deactivated"}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <select
                    aria-label={`Role for ${user.email}`}
                    className="field md:w-36"
                    value={user.role}
                    disabled={self}
                    onChange={(e) => open({ user, role: e.target.value as UserRole })}
                  >
                    <option value="user">User</option>
                    <option value="creator">Creator</option>
                    <option value="admin">Admin</option>
                  </select>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="shrink-0 md:w-28"
                    aria-label={`Deactivate ${user.email}`}
                    disabled={self || !!user.deactivated_at}
                    onClick={() => open({ user })}
                  >
                    Deactivate
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {pending && (
        <ConfirmDialog
          title={pending.role ? "Change role?" : "Deactivate user?"}
          confirmLabel={pending.role ? "Change role" : "Deactivate"}
          busy={busy}
          error={actionError}
          onConfirm={confirm}
          onClose={() => open(null)}
        >
          {pending.role
            ? `${pending.user.email} will change from ${pending.user.role} to ${pending.role}.`
            : `${pending.user.email} will be marked as deactivated. This screen can’t undo it.`}
        </ConfirmDialog>
      )}
    </section>
  );
}
