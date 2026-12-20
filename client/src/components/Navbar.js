import { NavLink } from "react-router-dom";

function Navbar() {
  const getNavLinkClass = ({ isActive }) =>
    isActive ? "nav-link active" : "nav-link";

  return (
    <header className="app-header">
      <div className="navbar-container">
        <NavLink to="/" className="brand">
          TaskHubly
        </NavLink>

        <nav className="main-navigation" aria-label="Main navigation">
          <NavLink to="/" end className={getNavLinkClass}>
            Dashboard
          </NavLink>

          <NavLink to="/projects" className={getNavLinkClass}>
            Projects
          </NavLink>

          <NavLink to="/tasks" className={getNavLinkClass}>
            My Tasks
          </NavLink>
        </nav>
      </div>
    </header>
  );
}

export default Navbar;
