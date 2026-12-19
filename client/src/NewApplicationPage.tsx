import { Link, useNavigate } from "react-router";
import ApplicationForm from "./ApplicationForm";
import { createApplication } from "./api";
import { flashState } from "./flash";
import { useDocumentTitle } from "./useDocumentTitle";

export default function NewApplicationPage() {
  const navigate = useNavigate();

  useDocumentTitle("New application");

  return (
    <section>
      <p>
        <Link to="/applications">← Back to applications</Link>
      </p>
      <h1>New application</h1>
      <ApplicationForm
        submitLabel="Create application"
        cancelTo="/applications"
        onSubmit={async (input) => {
          const created = await createApplication(input);
          navigate(`/applications/${created.id}`, {
            state: flashState("Application created."),
          });
        }}
      />
    </section>
  );
}