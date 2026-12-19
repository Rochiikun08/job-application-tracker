import { useCallback } from "react";
import { Link, useNavigate, useParams } from "react-router";
import ApplicationForm from "./ApplicationForm";
import { getApplication, updateApplication } from "./api";
import { diffInput, toFormValues, toInput } from "./formValues";
import { parseId } from "./ids";
import { useFetch } from "./useFetch";
import { flashState } from "./flash";
import { useDocumentTitle } from "./useDocumentTitle";

function EditApplication({ id }: { id: number }) {
  const navigate = useNavigate();
  const load = useCallback(
    (signal: AbortSignal) => getApplication(id, signal),
    [id],
  );
  const { state, retry } = useFetch(load);
  useDocumentTitle(
    state.kind === "ready" ? `Edit ${state.data.company}` : "Edit application",
  );
  const backTo = `/applications/${id}`;

  if (state.kind === "loading") {
    return (
      <section>
        <p role="status">Loading application…</p>
      </section>
    );
  }

  if (state.kind === "error") {
    if (state.status === 404) {
      return (
        <section>
          <p>
            <Link to="/applications">← Back to applications</Link>
          </p>
          <h1>Application not found</h1>
          <p>There's no application with that id.</p>
        </section>
      );
    }
    return (
      <section>
        <p>
          <Link to="/applications">← Back to applications</Link>
        </p>
        <div role="alert">
          <p>Could not load this application: {state.message}</p>
          <button onClick={retry}>Try again</button>
        </div>
      </section>
    );
  }

  const application = state.data;
  const initialValues = toFormValues(application);
  // What the server holds now, in the same shape as what the form produces
  const original = toInput(initialValues);

  return (
    <section>
      <p>
        <Link to={backTo}>← Back to application</Link>
      </p>
      <h1>Edit {application.company}</h1>
      <ApplicationForm
        initialValues={initialValues}
        submitLabel="Save changes"
        cancelTo={backTo}
        onSubmit={async (input) => {
          const changes = diffInput(original, input);
          // Your API rejects an empty PATCH, so don't send one
          if (Object.keys(changes).length === 0) {
            navigate(backTo, { state: flashState("No changes to save.") });
            return;
          }
          await updateApplication(id, changes);
          navigate(backTo, { state: flashState("Changes saved.") });
        }}
      />
    </section>
  );
}

export default function EditApplicationPage() {
  const { id } = useParams();
  const parsed = parseId(id);

  if (parsed === null) {
    return (
      <section>
        <p>
          <Link to="/applications">← Back to applications</Link>
        </p>
        <h1>Invalid application id</h1>
        <p>The id in the address must be a positive whole number.</p>
      </section>
    );
  }

  // key={parsed} starts a fresh component for each id
  return <EditApplication key={parsed} id={parsed} />;
}