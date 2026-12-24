import { useEffect, useState } from "react";
import { ApiError, apiGet } from "../../lib/api";

export const errorText = (e: unknown) =>
  e instanceof ApiError ? e.message : "Couldn’t reach the server.";

export function useLoad<T>(path: string) {
  const [state, setState] = useState<{ data?: T; error?: string }>({});
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let live = true;
    apiGet<{ data: T }>(path).then(
      ({ data }) => live && setState({ data }),
      (e) => live && setState({ error: errorText(e) }),
    );
    return () => {
      live = false;
    };
  }, [path, attempt]);

  const retry = () => {
    setState({});
    setAttempt((n) => n + 1);
  };
  const setData = (update: (data: T) => T) =>
    setState((s) => (s.data ? { data: update(s.data) } : s));

  return { ...state, retry, setData };
}
