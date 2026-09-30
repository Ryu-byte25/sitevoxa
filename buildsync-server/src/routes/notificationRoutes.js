import express from "express";
import {
  createNotificationController,
  getNotificationsController,
  getUnreadNotificationCountController,
  getNotificationByIdController,
  markNotificationAsReadController,
  markAllNotificationsAsReadController,
  deleteNotificationController,
} from "../controllers/notificationController.js";
import { authenticate, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();
router.use(authenticate);

// Every user may read and manage only their own notifications; the service
// layer receives both companyId and userId for those operations.
router.get("/notifications", getNotificationsController);
router.get("/notifications/unread-count", getUnreadNotificationCountController);
router.patch("/notifications/read-all", markAllNotificationsAsReadController);
router.get("/notifications/:notificationId", getNotificationByIdController);
router.patch("/notifications/:notificationId/read", markNotificationAsReadController);
router.delete("/notifications/:notificationId", deleteNotificationController);

// Ad-hoc notification creation is a management operation. Normal application
// notifications should continue to be created internally by server services.
router.post(
  "/notifications",
  authorize("owner", "admin", "project_manager"),
  createNotificationController
);

export default router;
