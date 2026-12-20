import { Router } from "express";

import {
  postTaskController,
  getAllTasksController,
  getTaskByIdController,
  updateTaskController,
  deleteTaskController,
} from "../controllers/taskController.js";

import authenticate from "../middleware/authenticate.js";

const router = Router();

router.use(authenticate);

router.post("/", postTaskController);
router.get("/", getAllTasksController);
router.get("/:id", getTaskByIdController);
router.patch("/:id", updateTaskController);
router.delete("/:id", deleteTaskController);

export default router;
