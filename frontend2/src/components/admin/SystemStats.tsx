import { LoadState } from "./LoadState";
import { useLoad } from "./useLoad";

interface Stats {
  users: {
    total: number;
    last_7_days: number;
    last_30_days: number;
    premium: number;
    creators: number;
  };
  node_info: {
    elixir_version: string;
    erlang_version: string;
    uptime_secs: number;
    process_count: number;
    memory_mb: number;
  };
  // Both are {error: "unavailable"} or {} when Redis / Oban are down.
  cache_stats: Record<string, string>;
  oban_queues: Record<string, unknown>;
}

interface Queue {
  limit: number;
  running: unknown[];
  paused: boolean;
}

const isQueue = (q: unknown): q is Queue =>
  typeof q === "object" && q !== null && "running" in q;

function Facts({ title, items }: { title: string; items: [string, string | number][] }) {
  return (
    <div>
      <h3 className="text-xs font-semibold uppercase tracking-wider text-subtle">{title}</h3>
      {items.length === 0 ? (
        <p className="mt-3 text-sm text-muted">Unavailable</p>
      ) : (
        <dl className="mt-3 space-y-2 text-sm">
          {items.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4">
              <dt className="text-muted">{label}</dt>
              <dd className="text-right font-semibold tabular-nums text-ink">{value}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}

export function SystemStats() {
  const { data, error, retry } = useLoad<Stats>("/superadmin/system/stats");

  const up = data?.node_info.uptime_secs ?? 0;

  return (
    <section aria-labelledby="stats-heading" className="card reveal">
      <h2 id="stats-heading" className="font-display text-2xl font-bold text-ink">
        System stats
      </h2>
      {!data ? (
        <LoadState error={error} onRetry={retry} />
      ) : (
        <>
          <dl className="mt-6 grid grid-cols-2 gap-6 md:grid-cols-5">
            {(
              [
                ["Users", data.users.total],
                ["New, 7 days", data.users.last_7_days],
                ["New, 30 days", data.users.last_30_days],
                ["Premium", data.users.premium],
                ["Creators", data.users.creators],
              ] as const
            ).map(([label, value]) => (
              <div key={label} className="flex flex-col-reverse justify-end gap-1">
                <dt className="text-xs text-muted">{label}</dt>
                <dd className="font-display text-3xl font-bold tabular-nums text-ink">
                  {value.toLocaleString()}
                </dd>
              </div>
            ))}
          </dl>
          <div className="mt-10 grid gap-8 md:grid-cols-3">
            <Facts
              title="Server"
              items={[
                ["Uptime", `${Math.floor(up / 3600)}h ${Math.floor((up % 3600) / 60)}m`],
                ["Memory", `${data.node_info.memory_mb} MB`],
                ["Processes", data.node_info.process_count],
                ["Elixir / OTP", `${data.node_info.elixir_version} / ${data.node_info.erlang_version}`],
              ]}
            />
            <Facts
              title="Cache"
              items={Object.entries(data.cache_stats)
                .filter(([key]) => key !== "error")
                .map(([key, value]) => [key.replace(/_/g, " "), value])}
            />
            <Facts
              title="Job queues"
              items={Object.entries(data.oban_queues).flatMap(([name, q]) =>
                isQueue(q)
                  ? [[name, q.paused ? "paused" : `${q.running.length} / ${q.limit} running`] as [string, string]]
                  : [],
              )}
            />
          </div>
        </>
      )}
    </section>
  );
}
