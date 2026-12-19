import { useCallback } from "react";
import { Link, useParams } from "react-router";
import { getApplication, getHistory } from "./api";
import { formatDate, formatDateTime, safeHttpUrl } from "./format";
import StatusBadge from "./StatusBadge";
import { useFetch } from "./useFetch";
import DeleteApplicationButton from "./DeleteApplicationButton";
import { parseId } from "./ids";
import FlashMessage from "./FlashMessage";
import { useDocumentTitle } from "./useDocumentTitle";

function BackLink() {
  return (
    <p>
      <Link to="/applications">← Back to applications</Link>
    </p>
  );
}

function ApplicationDetail({ id }: { id: number }) {
  const load = useCallback(
    (signal: AbortSignal) =>
      Promise.all([getApplication(id, signal), getHistory(id, signal)]),
    [id],
  );
  const { state, retry } = useFetch(load);
  useDocumentTitle(
    state.kind === "ready" ? state.data[0].company : "Application",
  );

  if (state.kind === "loading") {
    return (
      <section>
        <BackLink />
        <p role="status">Loading application…</p>
      </section>
    );
  }

  if (state.kind === "error") {
    if (state.status === 404) {
      return (
        <section>
          <BackLink />
          <h1>Application not found</h1>
          <p>There's no application with that id.</p>
        </section>
      );
    }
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

  const [a, history] = state.data;
  const link = safeHttpUrl(a.jobUrl);

  return (
    <section>
      <BackLink />
      <FlashMessage />
      <div className="page-header">
        <h1>{a.company}</h1>
        <div className="actions">
          <Link to={`/applications/${a.id}/edit`} className="button">
            Edit
          </Link>
          <DeleteApplicationButton id={a.id} company={a.company} />
        </div>
      </div>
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
        {history.map((entry) => (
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

  // key={parsed} starts a fresh component for each id
  return <ApplicationDetail key={parsed} id={parsed} />;
}