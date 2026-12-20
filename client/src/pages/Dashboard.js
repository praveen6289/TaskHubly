import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { getProjects, getTasks } from "../services/api.js";
import useClock from "../hooks/useClock.js";
import styles from "./Dashboard.module.css";

const STATUS = {
  todo: "To Do",
  in_progress: "In Progress",
  done: "Completed",
};

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function formatDateTime(value) {
  if (!value) return "Not scheduled";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Invalid date";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function formatTime(value) {
  if (!value) return "—";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function dateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function isSameDay(first, second) {
  return dateKey(first) === dateKey(second);
}

function getCalendarDates(month) {
  const firstDay = new Date(month.getFullYear(), month.getMonth(), 1);
  const mondayOffset = (firstDay.getDay() + 6) % 7;

  const gridStart = new Date(
    firstDay.getFullYear(),
    firstDay.getMonth(),
    1 - mondayOffset,
  );

  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(gridStart);
    date.setDate(gridStart.getDate() + index);
    return date;
  });
}

function getTaskSchedule(task) {
  const start = task.startAt ? new Date(task.startAt) : null;
  const end = task.endAt ? new Date(task.endAt) : null;

  const validStart = start && !Number.isNaN(start.getTime()) ? start : null;
  const validEnd = end && !Number.isNaN(end.getTime()) ? end : null;

  return {
    start: validStart || validEnd,
    end: validEnd || validStart,
  };
}

function getTaskState(task, now) {
  if (task.status === "done") return "completed";

  const end = task.endAt ? new Date(task.endAt).getTime() : NaN;

  if (!Number.isNaN(end) && end < now) return "overdue";

  return "upcoming";
}

function Dashboard() {
  const navigate = useNavigate();
  const now = useClock();

  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [currentMonth, setCurrentMonth] = useState(
    () => new Date(new Date().getFullYear(), new Date().getMonth(), 1),
  );
  const [selectedDate, setSelectedDate] = useState(() => new Date());

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      try {
        setError("");

        const [taskResponse, projectResponse] = await Promise.all([
          getTasks(),
          getProjects(),
        ]);

        if (!active) return;

        setTasks(taskResponse.data || []);
        setProjects(projectResponse.data || []);
      } catch (err) {
        if (active) {
          setError(err.message || "Unable to load dashboard data.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    function handleVisibilityChange() {
      if (document.visibilityState === "visible") {
        loadDashboard();
      }
    }

    loadDashboard();

    window.addEventListener("focus", loadDashboard);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      active = false;
      window.removeEventListener("focus", loadDashboard);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  const summary = useMemo(
    () => ({
      total: tasks.length,
      todo: tasks.filter((task) => task.status === "todo").length,
      inProgress: tasks.filter((task) => task.status === "in_progress").length,
      completed: tasks.filter((task) => task.status === "done").length,
    }),
    [tasks],
  );

  const projectSummaries = useMemo(
    () =>
      projects.map((project) => {
        const projectTasks = tasks.filter(
          (task) => task.projectId === project.id,
        );

        const completed = projectTasks.filter(
          (task) => task.status === "done",
        ).length;

        return {
          ...project,
          totalTasks: projectTasks.length,
          completedTasks: completed,
          progress: projectTasks.length
            ? Math.round((completed / projectTasks.length) * 100)
            : 0,
        };
      }),
    [projects, tasks],
  );

  const overdueTasks = useMemo(
    () =>
      tasks
        .filter((task) => {
          if (!task.endAt || task.status === "done") return false;

          const deadline = new Date(task.endAt).getTime();
          return !Number.isNaN(deadline) && deadline < now;
        })
        .sort(
          (a, b) => new Date(a.endAt).getTime() - new Date(b.endAt).getTime(),
        ),
    [tasks, now],
  );

  const calendarDates = useMemo(
    () => getCalendarDates(currentMonth),
    [currentMonth],
  );

  const calendarTasks = useMemo(() => {
    const result = {};

    tasks.forEach((task) => {
      const { start, end } = getTaskSchedule(task);
      if (!start || !end) return;

      const firstDay = startOfDay(start);
      const lastDay = startOfDay(end);

      if (lastDay < firstDay) return;

      const cursor = new Date(firstDay);
      let safetyCount = 0;

      while (cursor <= lastDay && safetyCount < 370) {
        const key = dateKey(cursor);

        if (!result[key]) result[key] = [];
        result[key].push(task);

        cursor.setDate(cursor.getDate() + 1);
        safetyCount += 1;
      }
    });

    Object.values(result).forEach((dayTasks) => {
      dayTasks.sort((a, b) => {
        const first = getTaskSchedule(a).start?.getTime() || 0;
        const second = getTaskSchedule(b).start?.getTime() || 0;
        return first - second;
      });
    });

    return result;
  }, [tasks]);

  const selectedTasks = useMemo(
    () => calendarTasks[dateKey(selectedDate)] || [],
    [calendarTasks, selectedDate],
  );

  function getProjectName(projectId) {
    return (
      projects.find((project) => project.id === projectId)?.name || "Unassigned"
    );
  }

  function openTask(taskId) {
    navigate(`/tasks/${taskId}`);
  }

  function changeMonth(offset) {
    setCurrentMonth((previous) => {
      const next = new Date(
        previous.getFullYear(),
        previous.getMonth() + offset,
        1,
      );

      setSelectedDate(next);
      return next;
    });
  }

  function goToToday() {
    const today = new Date();

    setCurrentMonth(new Date(today.getFullYear(), today.getMonth(), 1));
    setSelectedDate(today);
  }

  if (loading) {
    return (
      <main className={styles.page}>
        <div className={styles.loading}>Loading your dashboard...</div>
      </main>
    );
  }

  if (error) {
    return (
      <main className={styles.page}>
        <div className={styles.error} role="alert">
          {error}
        </div>
        <button
          className={styles.primaryButton}
          onClick={() => window.location.reload()}
        >
          Retry
        </button>
      </main>
    );
  }

  const summaryCards = [
    {
      label: "Total Tasks",
      value: summary.total,
      description: "All your tasks",
      status: "all",
      className: styles.totalCard,
    },
    {
      label: "To Do",
      value: summary.todo,
      description: "Not started",
      status: "todo",
      className: styles.todoCard,
    },
    {
      label: "In Progress",
      value: summary.inProgress,
      description: "Currently active",
      status: "in_progress",
      className: styles.progressCard,
    },
    {
      label: "Completed",
      value: summary.completed,
      description: "Successfully finished",
      status: "done",
      className: styles.completedCard,
    },
  ];

  return (
    <main className={styles.page}>
      <header className={styles.pageHeader}>
        <div>
          <span className={styles.eyebrow}>WORKSPACE</span>
          <h1>Dashboard</h1>
          <p>Here's an overview of your projects and tasks.</p>
        </div>

        <Link to="/projects" className={styles.secondaryButton}>
          View Projects
        </Link>
      </header>

      <section className={styles.summaryGrid} aria-label="Task summary">
        {summaryCards.map((card) => (
          <button
            key={card.status}
            type="button"
            className={`${styles.summaryCard} ${card.className}`}
            onClick={() =>
              navigate(
                card.status === "all"
                  ? "/tasks"
                  : `/tasks?status=${card.status}`,
              )
            }
          >
            <span className={styles.cardLabel}>{card.label}</span>
            <strong className={styles.cardValue}>{card.value}</strong>
            <span className={styles.cardDescription}>{card.description}</span>
          </button>
        ))}
      </section>

      {overdueTasks.length > 0 && (
        <section className={styles.section}>
          <div className={styles.sectionHeader}>
            <div>
              <h2>Overdue Tasks</h2>
              <p>These tasks have passed their deadlines.</p>
            </div>
            <span className={styles.overdueCount}>
              {overdueTasks.length} overdue
            </span>
          </div>

          <div className={styles.taskList}>
            {overdueTasks.map((task) => (
              <button
                type="button"
                key={task.id}
                className={styles.overdueItem}
                onClick={() => openTask(task.id)}
              >
                <span className={styles.taskInformation}>
                  <strong>{task.title}</strong>
                  <span>{getProjectName(task.projectId)}</span>
                </span>

                <span className={styles.deadlineInformation}>
                  <span className={styles.overdueLabel}>Overdue</span>
                  <span>{formatDateTime(task.endAt)}</span>
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <div>
            <h2>Upcoming Tasks</h2>
            <p>View your scheduled tasks by day and month.</p>
          </div>
          <Link to="/tasks" className={styles.textLink}>
            View all tasks
          </Link>
        </div>

        <div className={styles.calendar}>
          <div className={styles.calendarToolbar}>
            <div className={styles.calendarMonth}>
              <h3>
                {new Intl.DateTimeFormat("en-IN", {
                  month: "long",
                  year: "numeric",
                }).format(currentMonth)}
              </h3>
              <span>Monthly schedule</span>
            </div>

            <div className={styles.calendarControls}>
              <button
                type="button"
                className={styles.todayButton}
                onClick={goToToday}
              >
                Today
              </button>
              <button
                type="button"
                className={styles.monthButton}
                aria-label="Previous month"
                onClick={() => changeMonth(-1)}
              >
                ‹
              </button>
              <button
                type="button"
                className={styles.monthButton}
                aria-label="Next month"
                onClick={() => changeMonth(1)}
              >
                ›
              </button>
            </div>
          </div>

          <div className={styles.calendarGrid}>
            {WEEKDAYS.map((day) => (
              <div className={styles.weekday} key={day}>
                {day}
              </div>
            ))}

            {calendarDates.map((date) => {
              const key = dateKey(date);
              const dayTasks = calendarTasks[key] || [];
              const isCurrentMonth =
                date.getMonth() === currentMonth.getMonth();
              const isToday = isSameDay(date, new Date());
              const isSelected = isSameDay(date, selectedDate);

              const visibleTasks = dayTasks.slice(0, 2);
              const remainingTasks = dayTasks.length - visibleTasks.length;

              return (
                <button
                  type="button"
                  key={key}
                  className={[
                    styles.calendarDay,
                    !isCurrentMonth ? styles.otherMonth : "",
                    isToday ? styles.today : "",
                    isSelected ? styles.selectedDay : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  onClick={() => setSelectedDate(date)}
                  aria-label={`${date.toDateString()}, ${dayTasks.length} tasks`}
                  aria-pressed={isSelected}
                >
                  <span className={styles.dayNumber}>{date.getDate()}</span>

                  <span className={styles.dayTaskList}>
                    {visibleTasks.map((task) => {
                      const state = getTaskState(task, now);

                      return (
                        <span
                          key={task.id}
                          className={`${styles.calendarTask} ${styles[`calendarTask_${state}`]}`}
                          title={task.title}
                        >
                          <span
                            className={styles.calendarTaskIndicator}
                            aria-hidden="true"
                          />
                          <span className={styles.calendarTaskLabel}>
                            {task.title}
                          </span>
                        </span>
                      );
                    })}

                    {remainingTasks > 0 && (
                      <span className={styles.moreTasks}>
                        +{remainingTasks}
                        <span className={styles.moreTasksLabel}> more</span>
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          <div className={styles.calendarLegend}>
            <span>
              <i className={styles.legendUpcoming} /> Upcoming
            </span>
            <span>
              <i className={styles.legendOverdue} /> Overdue
            </span>
            <span>
              <i className={styles.legendCompleted} /> Completed
            </span>
          </div>

          <div className={styles.selectedDaySection}>
            <div className={styles.selectedDayHeader}>
              <div>
                <h3>
                  {new Intl.DateTimeFormat("en-IN", {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  }).format(selectedDate)}
                </h3>
                <p>
                  {selectedTasks.length} scheduled{" "}
                  {selectedTasks.length === 1 ? "task" : "tasks"}
                </p>
              </div>
            </div>

            {selectedTasks.length === 0 ? (
              <div className={styles.calendarEmpty}>
                No tasks scheduled for this day.
              </div>
            ) : (
              <div className={styles.selectedTaskList}>
                {selectedTasks.map((task) => {
                  const state = getTaskState(task, now);
                  const schedule = getTaskSchedule(task);

                  return (
                    <button
                      type="button"
                      key={task.id}
                      className={styles.selectedTask}
                      onClick={() => openTask(task.id)}
                    >
                      <span
                        className={`${styles.taskStateDot} ${styles[`taskStateDot_${state}`]}`}
                      />
                      <span className={styles.selectedTaskInfo}>
                        <strong>{task.title}</strong>
                        <span>{getProjectName(task.projectId)}</span>
                        <span className={styles.selectedTaskTime}>
                          {formatTime(schedule.start)} –{" "}
                          {formatTime(schedule.end)}
                        </span>
                      </span>
                      <span
                        className={`${styles.selectedTaskStatus} ${styles[`selectedTaskStatus_${state}`]}`}
                      >
                        {state === "completed"
                          ? "Completed"
                          : state === "overdue"
                            ? "Overdue"
                            : STATUS[task.status] || "Upcoming"}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <div>
            <h2>My Projects</h2>
            <p>Track progress across your projects.</p>
          </div>
          <Link to="/projects" className={styles.textLink}>
            View all projects
          </Link>
        </div>

        {projectSummaries.length === 0 ? (
          <div className={styles.emptyState}>
            <h3>No projects yet</h3>
            <p>Create a project to start organizing your tasks.</p>
            <Link to="/projects" className={styles.primaryButton}>
              Create Project
            </Link>
          </div>
        ) : (
          <div className={styles.projectGrid}>
            {projectSummaries.map((project) => (
              <button
                type="button"
                key={project.id}
                className={styles.projectCard}
                onClick={() => navigate(`/projects/${project.id}`)}
              >
                <span className={styles.projectName}>{project.name}</span>
                <span className={styles.projectDescription}>
                  {project.description || "No description provided."}
                </span>
                <span className={styles.projectStats}>
                  <span>{project.totalTasks} tasks</span>
                  <span>{project.completedTasks} completed</span>
                </span>
                <span className={styles.progressTrack}>
                  <span
                    className={styles.progressFill}
                    style={{ width: `${project.progress}%` }}
                  />
                </span>
                <span className={styles.progressFooter}>
                  <span>Project progress</span>
                  <strong>{project.progress}%</strong>
                </span>
              </button>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default Dashboard;
