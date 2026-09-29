import express from "express";

import {
  register,
  login,
  getCurrentUser,
} from "../controllers/authController.js";
import { forgotPassword, resetPassword } from "../controllers/passwordResetController.js";
import { authenticate } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);
router.get("/me", authenticate, getCurrentUser);

export default router;