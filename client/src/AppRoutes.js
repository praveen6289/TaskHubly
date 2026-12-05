import { BrowserRouter, Routes, Route } from "react-router-dom";

import AppLayout from "./components/layout/AppLayout.js";
import Dashboard from "./pages/Dashboard.js";
import Projects from "./pages/Projects.js";
import ProjectDetails from "./pages/ProjectDetails.js";
import Tasks from "./pages/Tasks.js";
import TaskDetails from "./pages/TaskDetails.js";
import EditTask from "./pages/EditTask.js";
import NotFound from "./pages/NotFound.js";

export default function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/projects" element={<Projects />} />
          <Route path="/projects/:id" element={<ProjectDetails />} />
          <Route path="/tasks" element={<Tasks />} />
          <Route path="/tasks/:id/edit" element={<EditTask />} />
          <Route path="/tasks/:id" element={<TaskDetails />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
