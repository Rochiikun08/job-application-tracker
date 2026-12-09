import { useState } from "react";
import StatusBadge from "./StatusBadge";
import type { Status } from "./types";

const ALL_STATUSES: Status[] = [
  "wishlist",
  "applied",
  "online_assessment",
  "interview",
  "offer",
  "rejected",
  "withdrawn",
];

export default function App() {
  const [index, setIndex] = useState(0);

  return (
    <main>
      <h1>Job Application Tracker</h1>

      <h2>All statuses</h2>
      <ul>
        {ALL_STATUSES.map((status) => (
          <li key={status}>
            <StatusBadge status={status} />
          </li>
        ))}
      </ul>

      <h2>State demo</h2>
      <p>
        Current: <StatusBadge status={ALL_STATUSES[index]} />
      </p>
      <button onClick={() => setIndex((index + 1) % ALL_STATUSES.length)}>
        Next status
      </button>
    </main>
  );
}