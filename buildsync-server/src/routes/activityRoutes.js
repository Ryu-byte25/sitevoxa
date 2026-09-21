import express from "express";

import {
  createActivityController,
  getCompanyActivitiesController,
  getProjectActivitiesController,
  getActivityByIdController,
  deleteActivityController,
} from "../controllers/activityController.js";

import { authenticate } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(authenticate);

/*
 * Company activities
 */
router.get(
  "/activities",
  getCompanyActivitiesController
);

router.post(
  "/activities",
  createActivityController
);

/*
 * Project activities
 */
router.get(
  "/projects/:projectId/activities",
  getProjectActivitiesController
);

/*
 * Single activity
 */
router.get(
  "/activities/:activityId",
  getActivityByIdController
);

router.delete(
  "/activities/:activityId",
  deleteActivityController
);

export default router;