import { useNavigate } from "react-router-dom";
import Button from "../components/common/Button.js";
import styles from "./NotFound.module.css";

export default function NotFound() {
  const navigate = useNavigate();

  return (
    <section className={styles.container}>
      <p className={styles.code}>404</p>
      <h1>Page not found</h1>
      <p>The page you are looking for does not exist or may have moved.</p>
      <Button onClick={() => navigate("/app")}>Back to Dashboard</Button>
    </section>
  );
}
