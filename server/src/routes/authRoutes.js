import { Router } from "express";

import {
  registerController,
  loginController,
  getCurrentUserController,
  changePasswordController,
  logoutController,
} from "../controllers/authController.js";

import authenticate from "../middleware/authenticate.js";

const router = Router();

router.post("/register", registerController);
router.post("/login", loginController);

router.get("/me", authenticate, getCurrentUserController);
router.post("/change-password", authenticate, changePasswordController);
router.post("/logout", authenticate, logoutController);

export default router;
