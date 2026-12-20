import { Link } from "react-router-dom";
import styles from "./LandingPage.module.css";

import taskhublyLogo from "../assets/branding/taskhubly-logo.png";
import taskhublyIcon from "../assets/branding/taskhubly-icon.png";

const features = [
  {
    number: "01",
    icon: "▤",
    title: "Project Management",
    description: "Create, organize, update, and manage all your projects.",
  },
  {
    number: "02",
    icon: "✓",
    title: "Task Management",
    description: "Break projects into manageable tasks and track progress.",
  },
  {
    number: "03",
    icon: "▦",
    title: "Deadline Tracking",
    description: "Manage start dates, deadlines, and upcoming work.",
  },
  {
    number: "04",
    icon: "↗",
    title: "Progress Overview",
    description: "See task statuses and understand your overall progress.",
  },
];

function ProductPreview() {
  return (
    <div className={styles.preview}>
      <aside className={styles.previewSidebar}>
        <div className={styles.previewBrand}>
          <img src={taskhublyIcon} alt="" />
          <strong>TaskHubly</strong>
        </div>

        <div className={styles.previewNavActive}>▦ Dashboard</div>
        <div className={styles.previewNav}>▤ Projects</div>
        <div className={styles.previewNav}>✓ My Tasks</div>

        <div className={styles.previewProfile}>
          <span className={styles.previewAvatar}>P</span>
          Personal Workspace
        </div>
      </aside>

      <div className={styles.previewMain}>
        <div className={styles.previewTopbar}>
          <span>Workspace / Dashboard</span>
          <span className={styles.previewUser}>P</span>
        </div>

        <div className={styles.previewContent}>
          <div className={styles.previewHeading}>
            <div>
              <span>YOUR WORKSPACE</span>
              <h3>Dashboard</h3>
              <p>Here's an overview of your work.</p>
            </div>
            <span className={styles.previewDate}>Today</span>
          </div>

          <div className={styles.previewStats}>
            <div>
              <span>Total Tasks</span>
              <strong>24</strong>
              <small>Across all projects</small>
            </div>
            <div>
              <span>To Do</span>
              <strong>08</strong>
              <small>Waiting to start</small>
            </div>
            <div>
              <span>In Progress</span>
              <strong>10</strong>
              <small>Currently active</small>
            </div>
            <div>
              <span>Completed</span>
              <strong>06</strong>
              <small>Successfully finished</small>
            </div>
          </div>

          <div className={styles.previewPanel}>
            <div className={styles.previewPanelHeading}>
              <strong>Project Progress</strong>
              <span>View all</span>
            </div>

            {[
              ["Website Redesign", 78],
              ["Product Development", 55],
              ["Marketing Campaign", 35],
            ].map(([name, progress]) => (
              <div className={styles.progressItem} key={name}>
                <div>
                  <span>{name}</span>
                  <strong>{progress}%</strong>
                </div>
                <div className={styles.progressTrack}>
                  <span style={{ width: `${progress}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LandingPage() {
  return (
    <main className={styles.landingPage}>
      <header className={styles.navbar}>
        <Link to="/" className={styles.logo} aria-label="TaskHubly home">
          <img src={taskhublyLogo} alt="TaskHubly" />
        </Link>

        <nav className={styles.navLinks} aria-label="Main navigation">
          <a href="#features">Features</a>
          <a href="#how-it-works">How it works</a>
          <a href="#about">About</a>
        </nav>

        <div className={styles.navActions}>
          <Link to="/login" className={styles.loginLink}>
            Log in
          </Link>
          <Link to="/register" className={styles.navButton}>
            Get Started
          </Link>
        </div>
      </header>

      <section className={styles.hero}>
        <div className={styles.heroContent}>
          <span className={styles.eyebrow}>YOUR WORK. ORGANIZED.</span>

          <h1>
            Plan your work.
            <br />
            <span>Make progress.</span>
            <br />
            Get things done.
          </h1>

          <p>
            Bring your projects and tasks together in one organized workspace.
            Track progress, manage deadlines, and stay focused on what matters.
          </p>

          <div className={styles.heroActions}>
            <Link to="/register" className={styles.primaryButton}>
              Get Started <span aria-hidden="true">→</span>
            </Link>
            <a href="#features" className={styles.secondaryButton}>
              Explore Features
            </a>
          </div>

          <div className={styles.heroNote}>
            <span className={styles.noteDot} />A simpler way to manage your
            everyday work
          </div>
        </div>

        <div className={styles.heroVisual}>
          <div className={styles.visualGlow} />
          <ProductPreview />
        </div>
      </section>

      <section className={styles.featuresSection} id="features">
        <div className={styles.sectionHeading}>
          <span className={styles.eyebrow}>EVERYTHING IN ONE PLACE</span>
          <h2>Tools to keep your work moving</h2>
          <p>
            Manage the complete workflow, from creating a project to completing
            its tasks.
          </p>
        </div>

        <div className={styles.featureGrid}>
          {features.map((feature) => (
            <article className={styles.featureCard} key={feature.number}>
              <div className={styles.featureTop}>
                <span className={styles.featureIcon}>{feature.icon}</span>
                <span className={styles.featureNumber}>{feature.number}</span>
              </div>
              <h3>{feature.title}</h3>
              <p>{feature.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className={styles.workflowSection} id="how-it-works">
        <div className={styles.sectionHeading}>
          <span className={styles.eyebrow}>SIMPLE WORKFLOW</span>
          <h2>From planning to completion</h2>
          <p>Three simple steps to bring structure to your work.</p>
        </div>

        <div className={styles.workflowGrid}>
          <article className={styles.workflowCard}>
            <span>01</span>
            <h3>Create a project</h3>
            <p>Start by organizing your work into meaningful projects.</p>
          </article>

          <article className={styles.workflowCard}>
            <span>02</span>
            <h3>Add your tasks</h3>
            <p>
              Break projects into manageable tasks with start and end dates.
            </p>
          </article>

          <article className={styles.workflowCard}>
            <span>03</span>
            <h3>Track your progress</h3>
            <p>
              Monitor task status, follow deadlines, and complete your work.
            </p>
          </article>
        </div>
      </section>

      <section className={styles.aboutSection} id="about">
        <div>
          <span className={styles.eyebrow}>BUILT FOR CLARITY</span>
          <h2>Less scattered work. More focused progress.</h2>
          <p>
            TaskHubly brings projects, tasks, and progress tracking into a
            single workspace, helping you spend less time organizing and more
            time doing.
          </p>
        </div>

        <img
          src={taskhublyIcon}
          alt="TaskHubly application icon"
          className={styles.aboutLogo}
        />
      </section>

      <section className={styles.ctaSection}>
        <span className={styles.eyebrow}>READY TO GET ORGANIZED?</span>
        <h2>Your next productive day starts here.</h2>
        <p>Create your account and bring your work together.</p>
        <Link to="/register" className={styles.ctaButton}>
          Create Your Account <span aria-hidden="true">→</span>
        </Link>
      </section>

      <footer className={styles.footer}>
        <Link to="/" className={styles.logo} aria-label="TaskHubly home">
          <img src={taskhublyLogo} alt="TaskHubly" />
        </Link>
        <span>Organize your work. Make progress.</span>
        <span>© {new Date().getFullYear()} TaskHubly</span>
      </footer>
    </main>
  );
}
