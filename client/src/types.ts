export const STATUSES = [
  "wishlist",
  "applied",
  "online_assessment",
  "interview",
  "offer",
  "rejected",
  "withdrawn",
] as const;

export type Status = (typeof STATUSES)[number];

// Mirrors the object returned by GET /applications
export interface Application {
  id: number;
  company: string;
  role: string;
  status: Status;
  jobUrl: string | null;
  location: string | null;
  source: string | null;
  dateApplied: string | null;
  followUpOn: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

// Mirrors one entry of GET /applications/:id/history (used tomorrow)
export interface StatusHistoryEntry {
  id: number;
  fromStatus: Status | null;
  toStatus: Status;
  changedAt: string;
  note: string | null;
}