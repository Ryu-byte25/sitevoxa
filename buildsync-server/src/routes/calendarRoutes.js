import express from "express";

import {
  createCalendarEventController,
  getCompanyCalendarEventsController,
  getProjectCalendarEventsController,
  getCalendarEventController,
  updateCalendarEventController,
  deleteCalendarEventController,
  getUpcomingCalendarEventsController,
} from "../controllers/calendarController.js";
import { authenticate, authorize } from "../middleware/authMiddleware.js";
import { authorizeProjectAccess } from "../middleware/projectAccessMiddleware.js";

const router = express.Router();
router.use(authenticate);

// Company-level calendar endpoints are still service-scoped; clients cannot
// create internal events.
router.post(
  "/calendar/events",
  authorize("owner", "admin", "project_manager", "site_engineer"),
  createCalendarEventController
);
router.get("/calendar/events", getCompanyCalendarEventsController);
router.get("/calendar/upcoming", getUpcomingCalendarEventsController);

// A project calendar must follow the exact same assignment rules as the
// project itself.
router.get(
  "/projects/:projectId/calendar",
  authorize("owner", "admin", "project_manager", "site_engineer", "worker", "client"),
  authorizeProjectAccess(),
  getProjectCalendarEventsController
);

router.get("/calendar/events/:eventId", getCalendarEventController);
router.patch(
  "/calendar/events/:eventId",
  authorize("owner", "admin", "project_manager", "site_engineer"),
  updateCalendarEventController
);
router.delete(
  "/calendar/events/:eventId",
  authorize("owner", "admin", "project_manager"),
  deleteCalendarEventController
);

export default router;
