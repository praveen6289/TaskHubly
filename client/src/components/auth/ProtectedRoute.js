import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.js";

export default function ProtectedRoute() {
  const { user, loading, authError, restoreSession } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div style={styles.container}>
        <p>Checking your session...</p>
      </div>
    );
  }

  if (authError) {
    return (
      <div style={styles.container}>
        <h2>Unable to connect</h2>
        <p>{authError}</p>
        <button type="button" onClick={restoreSession}>
          Try again
        </button>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
}

const styles = {
  container: {
    minHeight: "100vh",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: "12px",
    padding: "24px",
    color: "#475569",
  },
};
