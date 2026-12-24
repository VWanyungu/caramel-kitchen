import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { CheckSquare, Square } from "lucide-react";
import { Button } from "../components/ui";
import { ApiError, apiGet } from "../lib/api";

interface SharedList {
  name: string | null;
  items: {
    name?: unknown;
    quantity?: unknown;
    unit?: unknown;
    notes?: unknown;
    checked?: unknown;
  }[];
  checked_ids: number[] | null;
}

interface Result {
  key: string;
  list?: SharedList;
  missing?: boolean;
}

// Items are free-form maps written by the list owner, so never render them raw.
const text = (value: unknown) =>
  typeof value === "string" || typeof value === "number" ? String(value) : "";

export function SharedListPage() {
  const { token = "" } = useParams();
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const key = `${token}:${attempt}`;

  useEffect(() => {
    let cancelled = false;
    apiGet<{ data: SharedList }>(
      `/shopping/shared/${encodeURIComponent(token)}`,
      undefined,
      { auth: false },
    ).then(
      ({ data }) => {
        if (!cancelled) setResult({ key, list: data });
      },
      (error: unknown) => {
        if (!cancelled)
          setResult({ key, missing: error instanceof ApiError && error.status === 404 });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [token, key]);

  const current = result?.key === key ? result : null;
  const list = current?.list;
  const items = (list?.items ?? []).map((item, index) => ({
    ...item,
    done: item.checked === true || !!list?.checked_ids?.includes(index),
  }));

  return (
    <main className="page max-w-2xl font-sans text-ink">
      <span className="eyebrow">Shared with you</span>
      <h1 className="page-title break-words">{list?.name || "Shared shopping list"}</h1>

      {!current && (
        <div role="status" className="card mt-8 space-y-4">
          <span className="sr-only">Loading shopping list</span>
          {[0, 1, 2, 3].map((row) => (
            <div key={row} className="h-5 rounded-full bg-surface motion-safe:animate-pulse" />
          ))}
        </div>
      )}

      {current && !list && (
        <div role="alert" className="card mt-8">
          <p className="text-sm text-red-600 dark:text-red-400">
            {current.missing
              ? "This shared list was not found. The link may be wrong, or the list was deleted."
              : "We couldn't load this list. Check your connection and try again."}
          </p>
          {!current.missing && (
            <Button variant="outline" className="mt-4" onClick={() => setAttempt((n) => n + 1)}>
              Try again
            </Button>
          )}
        </div>
      )}

      {list && (
        <>
          <p className="mt-3 text-sm text-muted">
            {items.length === 0
              ? "Read-only view."
              : `Read-only view. ${items.filter((i) => i.done).length} of ${items.length} checked off.`}
          </p>
          <div className="card mt-8">
            {items.length === 0 ? (
              <p className="text-center text-sm text-muted">This list has no items yet.</p>
            ) : (
              <ul className="divide-y divide-line">
                {items.map((item, index) => {
                  const Box = item.done ? CheckSquare : Square;
                  return (
                    <li key={index} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                      <Box
                        size={18}
                        aria-hidden="true"
                        className={`mt-0.5 shrink-0 ${item.done ? "text-caramel" : "text-subtle"}`}
                      />
                      <div className="min-w-0 flex-1 break-words">
                        <p className={`text-sm font-semibold ${item.done ? "text-subtle line-through" : ""}`}>
                          {text(item.name)}
                          {item.done && <span className="sr-only"> (checked off)</span>}
                        </p>
                        {text(item.notes) && (
                          <p className="mt-0.5 text-xs text-subtle">{text(item.notes)}</p>
                        )}
                      </div>
                      <span className="max-w-[40%] break-words text-right text-xs tabular-nums text-muted">
                        {text(item.quantity)} {text(item.unit)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </>
      )}

      <p className="mt-8 text-sm">
        <Link to="/shopping-list" className="font-semibold text-caramel hover:underline">
          Go to your own shopping list
        </Link>
      </p>
    </main>
  );
}
