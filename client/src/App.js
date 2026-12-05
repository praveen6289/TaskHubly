import { useState, useEffect, useRef } from "react";
import Header from "./Header.js";
import TaskItem from "./components/TaskItem.js";
import TaskFilter from "./components/TaskFilter.js";

function App() {
  const [count, setCount] = useState(0);
  const [tasks, setTasks] = useState([]);
  const [newTask, setNewTask] = useState("");
  const [showChecker, setShowChecker] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showFetchDemo, setShowFetchDemo] = useState(false);
  const [useAbort, setUseAbort] = useState(false);
  const [statusFilter, setStatusFilter] = useState("all");
  const inputRef = useRef(null);
  const clickCountRef = useRef(0);

  useEffect(() => {
    console.log("Effect 1: No dependency array");
  });
  useEffect(() => {
    console.log("Effect 2: Empty dependency array");
  }, []);

  useEffect(() => {
    console.log("Effect 3: Count changed:", count);
  }, [count]);

  useEffect(() => {
    const controller = new AbortController();
    setError("");
    async function fetchTasks() {
      try {
        const response = await fetch("/api/tasks", {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("Failed to fetch tasks");
        }

        const result = await response.json();
        setTasks(result.data);
      } catch (error) {
        if (error.name !== "AbortError") {
          setError(error.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchTasks();

    return () => {
      controller.abort();
    };
  }, []);

  function handleRefClick() {
    clickCountRef.current += 1;

    console.log("Ref clicks:", clickCountRef.current);
  }

  function handleHeaderClick() {
    console.log("Header button clicked!");
  }

  // 1. Increase by one
  function handleIncrement() {
    setCount((previousCount) => previousCount + 1);
  }

  // 2. Decrease by one, but never below zero
  function handleDecrement() {
    setCount((previousCount) => Math.max(previousCount - 1, 0));
  }

  // 3. Reset to zero
  function handleReset() {
    setCount(0);
  }

  // 4. Increase by three using functional updates
  function handleTripleIncrement() {
    setCount((previousCount) => previousCount + 1);
    setCount((previousCount) => previousCount + 1);
    setCount((previousCount) => previousCount + 1);
  }

  function handleAddTask(event) {
    event.preventDefault();

    const trimmedTask = newTask.trim();

    if (!trimmedTask) {
      setError("Add a valid Task");
      return;
    }

    setTasks((previousTasks) => [
      ...previousTasks,
      {
        id: crypto.randomUUID(),
        title: trimmedTask,
        completed: false,
      },
    ]);

    setNewTask("");
    setError("");
  }

  function handleDeleteTask(taskId) {
    setTasks((previousTasks) =>
      previousTasks.filter((task) => task.id !== taskId),
    );
  }

  function handleToggleTask(taskId) {
    setTasks((previousTasks) =>
      previousTasks.map((task) =>
        task.id === taskId ? { ...task, completed: !task.completed } : task,
      ),
    );
  }
  const totalTasks = tasks.length;

  const completedTasks = tasks.filter((task) => task.completed === true).length;

  const pendingTasks = totalTasks - completedTasks;

  const filteredTasks = tasks.filter((task) => {
    if (statusFilter === "completed") {
      return task.completed === true;
    }

    if (statusFilter === "pending") {
      return task.completed === false;
    }

    return true;
  });

  return (
    <>
      <Header
        title="TaskHubly"
        subtitle="Organize your work. Achieve your goals."
        onAction={handleHeaderClick}
      />

      <p>Manage your tasks and projects efficiently.</p>

      <section>
        <h2>Counter: {count}</h2>
        {count === 0 && <p>Your counter is currently zero.</p>}
        <p>{count >= 5 ? "Keep going!" : "You are just getting started."}</p>
        {count >= 5 && <p>You have reached 5 or more!</p>}
        <button onClick={handleIncrement} disabled={count >= 10}>
          Increase
        </button>
        <button onClick={handleDecrement}>Decrease</button>
        <button onClick={handleReset}>Reset</button>
        <button onClick={handleTripleIncrement}>Increase by 3</button>
        <button onClick={handleRefClick}>Increase Ref Counter</button>
        <button onClick={() => setCount((previous) => previous + 1)}>
          Increase State Counter
        </button>
      </section>

      <section className="task-body">
        <h2 className="task-body-title">Task Manager</h2>
        <div className="task-details">
          <p>Total Tasks : {totalTasks}</p>
          <p>Completed: {completedTasks}</p>
          <p>Pending: {pendingTasks}</p>
        </div>

        <form onSubmit={handleAddTask}>
          <input
            ref={inputRef}
            type="text"
            placeholder="Enter a task"
            value={newTask}
            className="task-input"
            onChange={(event) => setNewTask(event.target.value)}
            required
          />

          <button type="submit">Add Task</button>
        </form>

        <TaskFilter
          currentFilter={statusFilter}
          setStatusFilter={setStatusFilter}
        />
        <ul>
          {filteredTasks.map((task) => (
            <TaskItem
              key={task.id}
              task={task}
              onToggle={handleToggleTask}
              onDelete={handleDeleteTask}
            />
          ))}
        </ul>

        {loading ? <p>Loading tasks...</p> : error ? <p>{error}</p> : null}

        <button onClick={() => setShowChecker(!showChecker)}>
          {showChecker ? "Stop Checker" : "Start Checker"}
        </button>

        {showChecker ? <NotificationChecker /> : null}
      </section>
      <section>
        <h2>AbortController Experiment</h2>

        <button
          onClick={() => {
            setUseAbort(false);
            setShowFetchDemo(true);
          }}
        >
          Test Without Abort
        </button>

        <button
          onClick={() => {
            setUseAbort(true);
            setShowFetchDemo(true);
          }}
        >
          Test With Abort
        </button>

        <button onClick={() => setShowFetchDemo(false)}>
          Unmount Component
        </button>

        {showFetchDemo ? <FetchAbortDemo useAbort={useAbort} /> : null}
      </section>
    </>
  );
}

export default App;

function NotificationChecker() {
  useEffect(() => {
    const timerId = setInterval(() => {
      console.log("Checking notifications...");
    }, 5000);

    return () => {
      clearInterval(timerId);
      console.log("Notification checker stopped");
    };
  }, []);

  return <p>Notification checker is running.</p>;
}

function FetchAbortDemo({ useAbort }) {
  useEffect(() => {
    const controller = new AbortController();

    console.log("1. Component mounted");

    async function loadTasks() {
      try {
        console.log("2. API request started");

        const response = await fetch("/api/tasks", {
          ...(useAbort ? { signal: controller.signal } : {}),
        });

        console.log("3. API response received");

        const result = await response.json();

        console.log("4. Tasks received:", result.data.length);
      } catch (error) {
        if (error.name === "AbortError") {
          console.log("5. API request CANCELLED");
        } else {
          console.error("API error:", error);
        }
      }
    }

    loadTasks();

    return () => {
      console.log("Component cleanup");

      if (useAbort) {
        controller.abort();
      }
    };
  }, [useAbort]);

  return <p>Fetch experiment is running. Check Console.</p>;
}
