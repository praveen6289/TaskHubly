import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.js";
import styles from "./AuthPage.module.css";
import taskhublyLogo from "../assets/branding/taskhubly-logo.png";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      await login({ email: email.trim(), password });

      const destination = location.state?.from?.pathname || "/app";
      navigate(destination, { replace: true });
    } catch (requestError) {
      setError(requestError.message || "Unable to log in");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className={styles.page}>
      <section className={styles.card}>
        <Link to="/" className={styles.backLink}>
          <span aria-hidden="true">←</span>
          Back to Home
        </Link>

        <Link to="/" className={styles.brandLink} aria-label="TaskHubly home">
          <img
            src={taskhublyLogo}
            alt="TaskHubly"
            className={styles.brandLogo}
          />
        </Link>

        <h1>Welcome back</h1>
        <p className={styles.subtitle}>Sign in to continue to TaskHubly.</p>

        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.field}>
            <label htmlFor="email">Email address</label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              maxLength={254}
              required
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
              required
            />
          </div>

          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}

          <button
            className={styles.submitButton}
            type="submit"
            disabled={submitting}
          >
            {submitting ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <p className={styles.footer}>
          Don't have an account? <Link to="/register">Create account</Link>
        </p>
      </section>
    </main>
  );
}
