import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { readFlash } from "./flash";

export default function FlashMessage() {
  const location = useLocation();
  const navigate = useNavigate();
  // Read once, when the component first appears
  const [message, setMessage] = useState<string | null>(() =>
    readFlash(location.state),
  );

  useEffect(() => {
    // Remove the message from this history entry, so refreshing the page
    // doesn't show it a second time
    if (readFlash(location.state) !== null) {
      navigate(`${location.pathname}${location.search}`, {
        replace: true,
        state: null,
      });
    }
  }, [location, navigate]);

  if (message === null) return null;

  return (
    <div role="status" className="flash">
      <span>{message}</span>
      <button
        type="button"
        aria-label="Dismiss message"
        onClick={() => setMessage(null)}
      >
        ×
      </button>
    </div>
  );
}