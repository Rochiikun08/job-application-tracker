import { useCallback, useEffect, useState } from "react";
import { ApiError, errorMessage } from "./api";

export type FetchState<T> =
  | { kind: "loading" }
  | { kind: "error"; message: string; status: number | null }
  | { kind: "ready"; data: T };

// Runs `load` when the component appears, and again when `load` changes or
// retry() is called. `load` MUST be wrapped in useCallback by the caller.
export function useFetch<T>(load: (signal: AbortSignal) => Promise<T>) {
  const [state, setState] = useState<FetchState<T>>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    load(controller.signal)
      .then((data) => setState({ kind: "ready", data }))
      .catch((err: unknown) => {
        // A cancelled request isn't a failure the user needs to see
        if (controller.signal.aborted) return;
        setState({
          kind: "error",
          message: errorMessage(err),
          status: err instanceof ApiError ? err.status : null,
        });
      });

    return () => controller.abort();
  }, [load, attempt]);

  const retry = useCallback(() => {
    setState({ kind: "loading" });
    setAttempt((n) => n + 1);
  }, []);

  return { state, retry };
}