import { Link, NavLink, Outlet } from "react-router";

export default function Layout() {
  return (
    <>
      <header className="site-header">
        <Link to="/applications" className="brand">
          Job Application Tracker
        </Link>
        <nav aria-label="Main">
          <NavLink to="/applications">Applications</NavLink>
        </nav>
      </header>
      <main>
        <Outlet />
      </main>
    </>
  );
}