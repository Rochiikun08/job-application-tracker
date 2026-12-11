import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { ApiError, errorMessage, getApplication, getHistory } from "./api";
import { formatDate, formatDateTime, safeHttpUrl } from "./format";
import StatusBadge from "./StatusBadge";
import type { Application, StatusHistoryEntry } from "./types";

type LoadState =
  | { kind: "loading" }
  | { kind: "not-found" }
  | { kind: "error"; message: string }
  | { kind: "ready"; application: Application; history: StatusHistoryEntry[] };

// URL values are user input, so check them like the server does.
function parseId(value: string | undefined): number | null {
  if (!value || !/^\d+$/.test(value)) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function BackLink() {
  return (
    <p>
      <Link to="/applications">← Back to applications</Link>
    </p>
  );
}

function ApplicationDetail({ id }: { id: number }) {
  const [state, setState] = useState<LoadState>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    // Both requests run at the same time
    Promise.all([
      getApplication(id, controller.signal),
      getHistory(id, controller.signal),
    ])
      .then(([application, history]) =>
        setState({ kind: "ready", application, history }),
      )
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        if (err instanceof ApiError && err.status === 404) {
          setState({ kind: "not-found" });
        } else {
          setState({ kind: "error", message: errorMessage(err) });
        }
      });

    return () => controller.abort();
  }, [id, attempt]);

  function retry() {
    setState({ kind: "loading" });
    setAttempt((n) => n + 1);
  }

  if (state.kind === "loading") {
    return (
      <section>
        <BackLink />
        <p role="status">Loading application…</p>
      </section>
    );
  }

  if (state.kind === "not-found") {
    return (
      <section>
        <BackLink />
        <h1>Application not found</h1>
        <p>There's no application with that id.</p>
      </section>
    );
  }

  if (state.kind === "error") {
    return (
      <section>
        <BackLink />
        <div role="alert">
          <p>Could not load this application: {state.message}</p>
          <button onClick={retry}>Try again</button>
        </div>
      </section>
    );
  }

  const a = state.application;
  const link = safeHttpUrl(a.jobUrl);

  return (
    <section>
      <BackLink />
      <h1>{a.company}</h1>
      <p>{a.role}</p>

      <dl className="details">
        <dt>Status</dt>
        <dd>
          <StatusBadge status={a.status} />
        </dd>
        <dt>Location</dt>
        <dd>{a.location ?? "—"}</dd>
        <dt>Source</dt>
        <dd>{a.source ?? "—"}</dd>
        <dt>Applied</dt>
        <dd>{formatDate(a.dateApplied)}</dd>
        <dt>Follow up</dt>
        <dd>{formatDate(a.followUpOn)}</dd>
        <dt>Job posting</dt>
        <dd>
          {link ? (
            <a href={link} target="_blank" rel="noopener noreferrer">
              Open posting
            </a>
          ) : (
            "—"
          )}
        </dd>
        <dt>Notes</dt>
        <dd className="notes">{a.notes ?? "—"}</dd>
        <dt>Last updated</dt>
        <dd>{formatDateTime(a.updatedAt)}</dd>
      </dl>

      <h2>Status history</h2>
      <ol className="history">
        {state.history.map((entry) => (
          <li key={entry.id}>
            {entry.fromStatus ? (
              <>
                <span>Changed from</span>
                <StatusBadge status={entry.fromStatus} />
                <span>to</span>
                <StatusBadge status={entry.toStatus} />
              </>
            ) : (
              <>
                <span>Created as</span>
                <StatusBadge status={entry.toStatus} />
              </>
            )}
            <time dateTime={entry.changedAt}>{formatDateTime(entry.changedAt)}</time>
          </li>
        ))}
      </ol>
    </section>
  );
}

export default function ApplicationDetailPage() {
  const { id } = useParams();
  const parsed = parseId(id);

  if (parsed === null) {
    return (
      <section>
        <BackLink />
        <h1>Invalid application id</h1>
        <p>The id in the address must be a positive whole number.</p>
      </section>
    );
  }

  // key={parsed} makes React start a fresh component for each id, so the
  // loading state resets without any extra code.
  return <ApplicationDetail key={parsed} id={parsed} />;
}