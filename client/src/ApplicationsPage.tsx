import { useCallback, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router";
import { getApplications } from "./api";
import { formatDate } from "./format";
import StatusBadge from "./StatusBadge";
import {
  STATUSES,
  STATUS_LABELS,
  isStatus,
  type Application,
  type Status,
} from "./types";
import { useFetch } from "./useFetch";
import FlashMessage from "./FlashMessage";
import { useDocumentTitle } from "./useDocumentTitle";

function countByStatus(applications: Application[]): Record<Status, number> {
  const counts = Object.fromEntries(STATUSES.map((s) => [s, 0])) as Record<
    Status,
    number
  >;
  for (const a of applications) counts[a.status] += 1;
  return counts;
}

export default function ApplicationsPage() {
  const load = useCallback((signal: AbortSignal) => getApplications(signal), []);
  const { state, retry } = useFetch(load);

  const [searchParams, setSearchParams] = useSearchParams();
  const rawStatus = searchParams.get("status");
  // An unknown value such as ?status=banana is simply ignored
  const selected: Status | null = isStatus(rawStatus) ? rawStatus : null;

  function choose(next: Status | null) {
    setSearchParams(next ? { status: next } : {});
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
  } else {
    const all = state.data;
    const counts = countByStatus(all);
    const visible = selected ? all.filter((a) => a.status === selected) : all;

    let list: ReactNode;
    if (all.length === 0) {
      list = <p>No applications yet.</p>;
    } else if (visible.length === 0) {
      list = <p>No applications with this status.</p>;
    } else {
      list = (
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
              {visible.map((a) => (
                <tr key={a.id}>
                  <td>
                    <Link to={`/applications/${a.id}`}>{a.company}</Link>
                  </td>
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

    body = (
      <>
        <div role="group" aria-label="Filter by status" className="filters">
          <button aria-pressed={selected === null} onClick={() => choose(null)}>
            All ({all.length})
          </button>
          {STATUSES.map((s) => (
            <button key={s} aria-pressed={selected === s} onClick={() => choose(s)}>
              {STATUS_LABELS[s]} ({counts[s]})
            </button>
          ))}
        </div>
        {list}
      </>
    );
  }

  useDocumentTitle("Applications");

  return (
    <section>
      <div className="page-header">
        <h1>Applications</h1>
        <Link to="/applications/new" className="button">
          New application
        </Link>
      </div>
      <FlashMessage />
      {body}
    </section>
  );
}