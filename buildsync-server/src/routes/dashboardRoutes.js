
import express from "express";

import {
  getDashboardMetricsController,
  getProjectMetricsController,
} from "../controllers/dashboardController.js";

import { authenticate } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(authenticate);

router.get(
  "/dashboard/metrics",
  getDashboardMetricsController
);

router.get(
  "/projects/:projectId/metrics",
  getProjectMetricsController
);

export default router;
