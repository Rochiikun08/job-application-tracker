import { Link } from "react-router";

export default function NotFoundPage() {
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