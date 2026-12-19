import { Link } from "react-router";
import { useDocumentTitle } from "./useDocumentTitle";

export default function NotFoundPage() {
  useDocumentTitle("Page not found");
  return (
    <section>
      <h1>Page not found</h1>
      <p>That address doesn't match any page.</p>
      <p>
        <Link to="/applications">Back to applications</Link>
      </p>
    </section>
  );
}