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

import { authenticate } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(authenticate);

/*
 * Company calendar
 */
router.post(
  "/calendar/events",
  createCalendarEventController
);

router.get(
  "/calendar/events",
  getCompanyCalendarEventsController
);

/*
 * Upcoming events
 */
router.get(
  "/calendar/upcoming",
  getUpcomingCalendarEventsController
);

/*
 * Project calendar
 */
router.get(
  "/projects/:projectId/calendar",
  getProjectCalendarEventsController
);

/*
 * Single calendar event
 */
router.get(
  "/calendar/events/:eventId",
  getCalendarEventController
);

router.patch(
  "/calendar/events/:eventId",
  updateCalendarEventController
);

router.delete(
  "/calendar/events/:eventId",
  deleteCalendarEventController
);

export default router;