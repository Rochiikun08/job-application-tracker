import type { Status } from "./types";

const LABELS: Record<Status, string> = {
  wishlist: "Wishlist",
  applied: "Applied",
  online_assessment: "Online assessment",
  interview: "Interview",
  offer: "Offer",
  rejected: "Rejected",
  withdrawn: "Withdrawn",
};

export default function StatusBadge({ status }: { status: Status }) {
  return <span className={`badge badge-${status}`}>{LABELS[status]}</span>;
}