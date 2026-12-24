import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus } from "lucide-react";
import { apiDelete, apiGet, apiPost, apiPut, ApiError } from "../lib/api";
import { Button } from "../components/ui";
import { CreatorAnalytics } from "../components/creator/CreatorAnalytics";
import { RecipeEditor } from "../components/creator/RecipeEditor";
import { errorText, type Recipe } from "../components/creator/recipe";

type Action = "publish" | "archive" | "delete";

export function CreatorDashboardPage() {
  const [recipes, setRecipes] = useState<Recipe[]>();
  const [loadError, setLoadError] = useState("");
  const [forbidden, setForbidden] = useState(false);
  const [tab, setTab] = useState<"recipes" | "analytics">("recipes");
  const [editing, setEditing] = useState<{ recipe?: Recipe }>();
  const [busyId, setBusyId] = useState<string>();
  const [actionError, setActionError] = useState("");

  const load = useCallback(
    () =>
      apiGet<{ data: Recipe[] }>("/admin/recipes").then(
        ({ data }) => {
          setRecipes(data);
          setLoadError("");
        },
        (e) => {
          // The server is the authority: the route also lets creators in, the API does not.
          if (e instanceof ApiError && e.status === 403) setForbidden(true);
          else setLoadError(errorText(e));
        },
      ),
    [],
  );

  useEffect(() => {
    void load();
  }, [load]);

  const edit = async (id: string) => {
    setBusyId(id);
    setActionError("");
    try {
      // The admin response has no ingredients, steps or servings; the public one does.
      const [full, admin] = await Promise.all([
        apiGet<{ data: Recipe }>(`/recipes/${id}`, undefined, { auth: false }),
        apiGet<{ data: Recipe }>(`/admin/recipes/${id}`),
      ]);
      setEditing({ recipe: { ...full.data, ...admin.data } });
    } catch (e) {
      setActionError(errorText(e));
    } finally {
      setBusyId(undefined);
    }
  };

  const act = async (recipe: Recipe, action: Action) => {
    const question = {
      publish: "",
      archive: `Archive "${recipe.title}"? It will no longer be public and its uploaded video is moved to storage archive.`,
      delete: `Delete "${recipe.title}" permanently? This cannot be undone.`,
    }[action];
    if (question && !window.confirm(question)) return;

    const path = `/admin/recipes/${recipe.id}`;
    setBusyId(recipe.id);
    setActionError("");
    try {
      if (action === "delete") {
        await apiDelete(path);
      } else {
        await apiPost(`${path}/${action}`);
        // shortcut: the publish endpoint validates but leaves drafts as drafts (content.ex
        // schedule_publish); move it out of draft and publish again. Remove once the backend is fixed.
        if (action === "publish" && recipe.status === "draft") {
          await apiPut(path, { status: "scheduled" });
          await apiPost(`${path}/publish`);
        }
      }
    } catch (e) {
      setActionError(errorText(e));
    } finally {
      await load();
      setBusyId(undefined);
    }
  };

  if (forbidden) {
    return (
      <main className="page text-center">
        <span className="eyebrow">Creator studio</span>
        <h1 className="page-title">Admin access needed</h1>
        <p className="mx-auto mt-4 max-w-md text-sm text-muted">
          Your account can't manage recipes. Only administrators can use the studio right now.
        </p>
        <Link to="/" className="mt-8 inline-block text-sm font-semibold text-caramel underline underline-offset-4">
          Back to home
        </Link>
      </main>
    );
  }

  return (
    <main className="page">
      <span className="eyebrow">Creator studio</span>
      <h1 className="page-title">Your kitchen, on record</h1>

      {editing ? (
        <div className="mt-10">
          <RecipeEditor recipe={editing.recipe} onSaved={load} onClose={() => setEditing(undefined)} />
        </div>
      ) : (
        <>
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
            <div className="flex gap-1">
              {(["recipes", "analytics"] as const).map((t) => (
                <Button key={t} size="sm" variant="ghost" aria-pressed={tab === t} className={`capitalize ${tab === t ? "bg-caramel/10 text-caramel!" : ""}`} onClick={() => setTab(t)}>
                  {t}
                </Button>
              ))}
            </div>
            <Button variant="primary" icon={<Plus size={14} />} onClick={() => setEditing({})}>
              New recipe
            </Button>
          </div>

          <div className="mt-8">
            {tab === "analytics" ? (
              <CreatorAnalytics />
            ) : (
              <>
                {actionError && <p role="alert" className="mb-4 text-sm text-red-600 dark:text-red-400">{actionError}</p>}
                {loadError && (
                  <div role="alert" className="mb-4 space-y-3">
                    <p className="text-sm text-red-600 dark:text-red-400">{loadError}</p>
                    <Button size="sm" onClick={load}>Try again</Button>
                  </div>
                )}
                {!recipes && !loadError && <p role="status" className="text-sm text-muted">Loading your recipes…</p>}
                {recipes?.length === 0 && (
                  <p className="card text-center text-sm text-muted">No recipes yet. Create your first draft.</p>
                )}
                {!!recipes?.length && (
                  <ul className="card divide-y divide-line py-2! md:py-2!">
                    {recipes.map((r) => (
                      <li key={r.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-ink">{r.title}</p>
                          <p className="text-xs capitalize text-subtle">{r.status}</p>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          <Button size="sm" variant="ghost" disabled={!!busyId} aria-label={`Edit ${r.title}`} onClick={() => edit(r.id)}>Edit</Button>
                          {r.status !== "live" && (
                            <Button size="sm" variant="ghost" disabled={!!busyId} aria-label={`Publish ${r.title}`} onClick={() => act(r, "publish")}>Publish</Button>
                          )}
                          {r.status !== "archived" && (
                            <Button size="sm" variant="ghost" disabled={!!busyId} aria-label={`Archive ${r.title}`} onClick={() => act(r, "archive")}>Archive</Button>
                          )}
                          <Button size="sm" variant="ghost" disabled={!!busyId} aria-label={`Delete ${r.title}`} className="hover:text-red-600!" onClick={() => act(r, "delete")}>Delete</Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </div>
        </>
      )}
    </main>
  );
}
