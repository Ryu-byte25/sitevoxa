import express from "express";
import { authenticate } from "../middleware/authMiddleware.js";
import {
  changePasswordController,
  getSettingsController,
  updateCompanyController,
  updateNotificationsController,
  updatePreferencesController,
  updateProfileController,
} from "../controllers/settingsController.js";

const router = express.Router();

router.use(authenticate);
router.get("/", getSettingsController);
router.patch("/profile", updateProfileController);
router.patch("/company", updateCompanyController);
router.patch("/notifications", updateNotificationsController);
router.patch("/preferences", updatePreferencesController);
router.patch("/password", changePasswordController);

export default router;
