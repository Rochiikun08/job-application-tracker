import { useRef, useState } from "react";
import { useNavigate } from "react-router";
import { ApiError, deleteApplication, errorMessage } from "./api";
import { flashState } from "./flash";

interface Props {
  id: number;
  company: string;
}

export default function DeleteApplicationButton({ id, company }: Props) {
  const navigate = useNavigate();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function open() {
    setError(null);
    dialogRef.current?.showModal();
  }

  function close() {
    dialogRef.current?.close();
  }

  async function confirm() {
    if (deleting) return;
    setDeleting(true);
    setError(null);
    try {
      await deleteApplication(id);
      navigate("/applications", { state: flashState("Application deleted.") });
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        // It's already gone (deleted in another tab, say), which is what the
        // user wanted anyway.
        navigate("/applications", {
          state: flashState("That application was already deleted."),
        });
        return;
      }
      // Keep the dialog open and show what went wrong
      setError(errorMessage(err));
      setDeleting(false);
    }
  }

  return (
    <>
      <button type="button" className="danger" onClick={open}>
        Delete
      </button>

      <dialog
        ref={dialogRef}
        className="dialog"
        aria-labelledby="delete-title"
        aria-describedby="delete-description"
        onCancel={(e) => {
          // "cancel" fires when Escape is pressed. Don't allow it mid-request.
          if (deleting) e.preventDefault();
        }}
      >
        <h2 id="delete-title">Delete {company}?</h2>
        <p id="delete-description">
          This also deletes its status history. This can't be undone.
        </p>

        {error && (
          <div role="alert" className="form-error">
            <p>Could not delete: {error}</p>
          </div>
        )}

        <div className="form-actions">
          <button type="button" onClick={close} disabled={deleting}>
            Cancel
          </button>
          <button
            type="button"
            className="danger"
            onClick={confirm}
            disabled={deleting}
          >
            {deleting ? "Deleting…" : "Delete permanently"}
          </button>
        </div>
      </dialog>
    </>
  );
}