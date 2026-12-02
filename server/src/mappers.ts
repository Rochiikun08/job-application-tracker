import type {
  Application,
  ApplicationRow,
  StatusHistoryEntry,
  StatusHistoryRow,
} from "./types.js";

export function toApplication(row: ApplicationRow): Application {
  return {
    id: row.id,
    company: row.company,
    role: row.role,
    status: row.status,
    jobUrl: row.job_url,
    location: row.location,
    source: row.source,
    dateApplied: row.date_applied,
    followUpOn: row.follow_up_on,
    notes: row.notes,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}

export function toHistoryEntry(row: StatusHistoryRow): StatusHistoryEntry {
  return {
    id: row.id,
    fromStatus: row.from_status,
    toStatus: row.to_status,
    changedAt: row.changed_at.toISOString(),
    note: row.note,
  };
}