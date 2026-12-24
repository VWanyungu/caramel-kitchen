import { Button } from "../ui";

export function LoadState({ error, onRetry }: { error?: string; onRetry: () => void }) {
  if (!error)
    return (
      <p role="status" className="mt-6 text-sm text-muted">
        Loading…
      </p>
    );

  return (
    <div role="alert" className="mt-6 flex flex-wrap items-center gap-4">
      <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
      <Button size="sm" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}
