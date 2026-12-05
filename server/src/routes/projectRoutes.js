import { Router } from "express";

import {
  postProjectController,
  getAllProjectsController,
  getProjectByIdController,
  updateProjectController,
  deleteProjectController,
} from "../controllers/projectController.js";

const router = Router();

router.post("/", postProjectController);
router.get("/", getAllProjectsController);
router.get("/:id", getProjectByIdController);
router.patch("/:id", updateProjectController);
router.delete("/:id", deleteProjectController);

export default router;