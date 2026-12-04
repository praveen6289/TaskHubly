import { BrowserRouter, Route, Routes } from "react-router-dom";

import Dashboard from "./pages/Dashboard.js";
import Tasks from "./pages/Tasks.js";
import TaskDetails from "./pages/TaskDetails.js";
import Navbar from "./components/Navbar.js";
import EditTask from "./pages/EditTask.js";

function AppRoutes() {
  return (
    <BrowserRouter>
      <Navbar />
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/tasks" element={<Tasks />} />
        <Route path="/tasks/:id" element={<TaskDetails />} />
        <Route path="/tasks/:id/edit" element={<EditTask />} />
      </Routes>
    </BrowserRouter>
  );
}

export default AppRoutes;
