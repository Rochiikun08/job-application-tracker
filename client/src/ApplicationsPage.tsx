import { useEffect, useState, type ReactNode } from "react";
import { getApplications } from "./api";
import { formatDate } from "./format";
import StatusBadge from "./StatusBadge";
import type { Application } from "./types";

// Exactly one of these three is true at any time, so the screen can't be
// "loading" and "failed" at once.
type LoadState =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "ready"; applications: Application[] };

export default function ApplicationsPage() {
  const [state, setState] = useState<LoadState>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    getApplications(controller.signal)
      .then((applications) => setState({ kind: "ready", applications }))
      .catch((err: unknown) => {
        // A cancelled request isn't a failure the user needs to see
        if (controller.signal.aborted) return;
        const message =
          err instanceof Error && err.name === "ApiError"
            ? err.message
            : "Could not reach the server. Is the API running?";
        setState({ kind: "error", message });
      });

    return () => controller.abort();
  }, [attempt]);

  function retry() {
    setState({ kind: "loading" });
    setAttempt((n) => n + 1);
  }

  let body: ReactNode;
  if (state.kind === "loading") {
    body = <p role="status">Loading applications…</p>;
  } else if (state.kind === "error") {
    body = (
      <div role="alert">
        <p>Could not load applications: {state.message}</p>
        <button onClick={retry}>Try again</button>
      </div>
    );
  } else if (state.applications.length === 0) {
    body = <p>No applications yet.</p>;
  } else {
    body = (
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Company</th>
              <th>Role</th>
              <th>Status</th>
              <th>Applied</th>
            </tr>
          </thead>
          <tbody>
            {state.applications.map((a) => (
              <tr key={a.id}>
                <td>{a.company}</td>
                <td>{a.role}</td>
                <td>
                  <StatusBadge status={a.status} />
                </td>
                <td>{formatDate(a.dateApplied)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <section>
      <h1>Applications</h1>
      {body}
    </section>
  );
}