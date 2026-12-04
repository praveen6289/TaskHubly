import { Link } from "react-router-dom";

function Navbar() {
  return (
    <nav>
      <Link to="/" style={{ margin: "10px 20px" }}>
        Dashboard
      </Link>

      <Link to="/tasks" style={{ margin: "10px 20px" }}>
        My Tasks
      </Link>
    </nav>
  );
}

export default Navbar;
