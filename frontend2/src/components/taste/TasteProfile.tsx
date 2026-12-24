import { Button } from "../ui";

export interface TasteVector {
  taste_vector: number[];
  survey_complete: boolean;
  dimensions: string[];
}

interface Props {
  profile: TasteVector | null;
  error: string;
  onRetry: () => void;
}

export function TasteProfile({ profile, error, onRetry }: Props) {
  return (
    <section className="card reveal" aria-labelledby="taste-profile-title">
      <h2 id="taste-profile-title" className="font-display text-xl font-bold text-ink">
        Your taste profile
      </h2>

      {error ? (
        <div className="mt-4 space-y-4">
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {error}
          </p>
          <Button size="sm" onClick={onRetry}>
            Try again
          </Button>
        </div>
      ) : !profile ? (
        <p role="status" className="mt-4 text-sm text-muted">
          Loading your profile...
        </p>
      ) : !profile.survey_complete ? (
        // The API returns a neutral default vector before the survey; don't show it as the user's taste.
        <p className="mt-4 text-sm text-muted">
          Nothing here yet. Finish the survey to see your profile.
        </p>
      ) : (
        <dl className="mt-6 space-y-4">
          {profile.dimensions.map((dim, i) => {
            const value = profile.taste_vector[i] ?? 0;
            return (
              <div key={dim}>
                <div className="flex justify-between text-xs font-semibold">
                  <dt className="capitalize text-ink">{dim}</dt>
                  <dd className="tabular-nums text-muted">{Math.round(value * 100)}%</dd>
                </div>
                <div aria-hidden className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface">
                  <div
                    className="h-full origin-left bg-caramel transition-transform duration-700 motion-reduce:transition-none"
                    style={{ transform: `scaleX(${value})` }}
                  />
                </div>
              </div>
            );
          })}
        </dl>
      )}
    </section>
  );
}
