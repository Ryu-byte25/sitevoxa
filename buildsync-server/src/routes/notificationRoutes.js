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

import { authenticate } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(authenticate);

/*
 * Notifications
 */
router.get(
  "/notifications",
  getNotificationsController
);

router.post(
  "/notifications",
  createNotificationController
);

/*
 * Unread count
 */
router.get(
  "/notifications/unread-count",
  getUnreadNotificationCountController
);

/*
 * Mark all as read
 */
router.patch(
  "/notifications/read-all",
  markAllNotificationsAsReadController
);

/*
 * Single notification
 */
router.get(
  "/notifications/:notificationId",
  getNotificationByIdController
);

router.patch(
  "/notifications/:notificationId/read",
  markNotificationAsReadController
);

router.delete(
  "/notifications/:notificationId",
  deleteNotificationController
);

export default router;