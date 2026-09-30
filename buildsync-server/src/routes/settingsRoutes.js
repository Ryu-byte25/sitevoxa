import express from "express";
import { authenticate, authorize } from "../middleware/authMiddleware.js";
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

// Every authenticated user owns their personal settings.
router.get("/", getSettingsController);
router.patch("/profile", updateProfileController);
router.patch("/notifications", updateNotificationsController);
router.patch("/preferences", updatePreferencesController);
router.patch("/password", changePasswordController);

// Company configuration is privileged workspace data. UI hiding alone is not
// security, so enforce owner/admin access at the API boundary as well.
router.patch(
  "/company",
  authorize("owner", "admin"),
  updateCompanyController
);

export default router;
