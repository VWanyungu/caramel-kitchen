import { useEffect, useState } from "react";
import { apiGet } from "../../lib/api";
import { Button } from "../ui";
import { errorText } from "./recipe";

interface Analytics {
  top_recipes: {
    id: string;
    title: string;
    view_count: number;
    save_count: number;
    cook_count: number;
    avg_rating: string | number | null;
  }[];
  user_growth: { total: number; last_7_days: number; last_30_days: number; premium: number };
  taste_dist: { avg_vector?: unknown; dimensions?: string[] };
  ai_queries: { total_queries: number };
}

const PERIODS = [
  ["last_7_days", "Last 7 days"],
  ["last_30_days", "Last 30 days"],
  ["all_time", "All time"],
];

export function CreatorAnalytics() {
  const [period, setPeriod] = useState("last_30_days");
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ key: string; data?: Analytics; error?: string }>();
  const key = `${period}:${attempt}`;

  useEffect(() => {
    let stale = false;
    apiGet<{ data: Analytics }>("/admin/analytics", { period })
      .then(({ data }) => !stale && setResult({ key, data }))
      .catch((e) => !stale && setResult({ key, error: errorText(e) }));
    return () => {
      stale = true;
    };
  }, [period, key]);

  const current = result?.key === key ? result : undefined;
  const data = current?.data;
  const taste = data?.taste_dist;

  return (
    <div className="space-y-6">
      <label className="block max-w-56 text-xs font-semibold text-muted">
        Period
        <select className="field mt-1.5" value={period} onChange={(e) => setPeriod(e.target.value)}>
          {PERIODS.map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </label>

      {!current && <p role="status" className="text-sm text-muted">Loading analytics…</p>}
      {current?.error && (
        <div role="alert" className="space-y-3">
          <p className="text-sm text-red-600 dark:text-red-400">{current.error}</p>
          <Button size="sm" onClick={() => setAttempt((a) => a + 1)}>Try again</Button>
        </div>
      )}

      {data && (
        <>
          <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[
              ["Users (all)", data.user_growth.total],
              ["New users, 7 days", data.user_growth.last_7_days],
              ["Premium users", data.user_growth.premium],
              ["AI questions (platform)", data.ai_queries.total_queries],
            ].map(([label, value]) => (
              <div key={label} className="card">
                <dt className="text-xs text-muted">{label}</dt>
                <dd className="mt-2 font-display text-3xl font-bold text-ink">{value}</dd>
              </div>
            ))}
          </dl>

          <section className="card">
            <h2 className="font-display text-2xl font-bold text-ink">Your top recipes</h2>
            {data.top_recipes.length === 0 ? (
              <p className="mt-3 text-sm text-muted">No live recipes published in this period.</p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="text-xs text-subtle">
                    <tr>
                      {["Recipe", "Views", "Saves", "Cooks", "Rating"].map((h) => (
                        <th key={h} scope="col" className="py-2 pr-4 font-semibold">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="text-ink">
                    {data.top_recipes.map((r) => (
                      <tr key={r.id}>
                        <th scope="row" className="py-2 pr-4 font-medium">{r.title}</th>
                        <td className="py-2 pr-4">{r.view_count}</td>
                        <td className="py-2 pr-4">{r.save_count}</td>
                        <td className="py-2 pr-4">{r.cook_count}</td>
                        <td className="py-2">{r.avg_rating == null ? "–" : Number(r.avg_rating).toFixed(1)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {Array.isArray(taste?.avg_vector) && (
            <section className="card">
              <h2 className="font-display text-2xl font-bold text-ink">Audience taste</h2>
              <ul className="mt-4 space-y-2">
                {taste.dimensions?.map((name, i) => {
                  const value = Math.round(Number((taste.avg_vector as number[])[i] ?? 0) * 100);
                  return (
                    <li key={name} className="grid grid-cols-[5rem_1fr_3rem] items-center gap-3 text-sm text-ink">
                      <span className="capitalize">{name}</span>
                      <span aria-hidden className="h-2 overflow-hidden rounded-full bg-surface">
                        <span className="block h-full bg-caramel" style={{ width: `${value}%` }} />
                      </span>
                      <span className="text-right text-muted">{value}%</span>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
