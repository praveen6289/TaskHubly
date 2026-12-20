import { BrowserRouter, Routes, Route } from "react-router-dom";

import { AuthProvider } from "./context/AuthContext.js";
import ProtectedRoute from "./components/auth/ProtectedRoute.js";
import GuestRoute from "./components/auth/GuestRoute.js";

import LandingPage from "./pages/LandingPage.js";
import Login from "./pages/Login.js";
import Register from "./pages/Register.js";
import Settings from "./pages/Settings.js";

import AppLayout from "./components/layout/AppLayout.js";
import Dashboard from "./pages/Dashboard.js";
import Projects from "./pages/Projects.js";
import ProjectDetails from "./pages/ProjectDetails.js";
import MyTasksPage from "./features/tasks/pages/MyTasksPage.js";
import TaskDetails from "./pages/TaskDetails.js";
import EditTask from "./pages/EditTask.js";
import NotFound from "./pages/NotFound.js";

export default function AppRoutes() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<LandingPage />} />

          <Route element={<GuestRoute />}>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
          </Route>

          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route path="/app" element={<Dashboard />} />
              <Route path="/projects" element={<Projects />} />
              <Route path="/projects/:id" element={<ProjectDetails />} />
              <Route path="/tasks" element={<MyTasksPage />} />
              <Route path="/tasks/:id/edit" element={<EditTask />} />
              <Route path="/tasks/:id" element={<TaskDetails />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
