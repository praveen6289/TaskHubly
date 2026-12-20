import { Router } from "express";

import {
  postProjectController,
  getAllProjectsController,
  getProjectByIdController,
  updateProjectController,
  deleteProjectController,
} from "../controllers/projectController.js";

import authenticate from "../middleware/authenticate.js";

const router = Router();

router.use(authenticate);

router.post("/", postProjectController);
router.get("/", getAllProjectsController);
router.get("/:id", getProjectByIdController);
router.patch("/:id", updateProjectController);
router.delete("/:id", deleteProjectController);

export default router;
