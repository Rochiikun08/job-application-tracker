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

export const STATUS_LABELS: Record<Status, string> = {
  wishlist: "Wishlist",
  applied: "Applied",
  online_assessment: "Online assessment",
  interview: "Interview",
  offer: "Offer",
  rejected: "Rejected",
  withdrawn: "Withdrawn",
};

// Checks that a value from the URL (or anywhere untyped) is a real status
export function isStatus(value: unknown): value is Status {
  return typeof value === "string" && (STATUSES as readonly string[]).includes(value);
}

// The body sent to POST /applications (and, partly, PATCH)
export interface ApplicationInput {
  company: string;
  role: string;
  status: Status;
  jobUrl: string | null;
  location: string | null;
  source: string | null;
  dateApplied: string | null;
  followUpOn: string | null;
  notes: string | null;
}