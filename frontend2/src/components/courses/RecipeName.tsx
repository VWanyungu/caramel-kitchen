import { useEffect, useState } from "react";
import { apiGet } from "../../lib/api";

/** A menu stores recipe ids only, so look the title up unless the caller already has it. */
export function RecipeName({ id, title }: { id: string; title?: string }) {
  const [fetched, setFetched] = useState<string>();

  useEffect(() => {
    if (title) return;
    apiGet<{ data: { title: string } }>(`/recipes/${encodeURIComponent(id)}`)
      .then(({ data }) => setFetched(data.title))
      .catch(() => setFetched("Unavailable recipe"));
  }, [id, title]);

  return <>{title ?? fetched ?? "Loading recipe…"}</>;
}
