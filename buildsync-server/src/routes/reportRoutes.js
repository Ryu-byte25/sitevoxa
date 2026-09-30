import express from "express";

import {
  getCompanyOverviewReportController,
  getProjectSummaryReportController,
  getFinancialReportController,
  getTaskProgressReportController,
  getTeamReportController,
  saveReportSnapshotController,
  getSavedReportsController,
} from "../controllers/reportController.js";

import {
  authenticate,
  authorize,
} from "../middleware/authMiddleware.js";
import { authorizeProjectAccess } from "../middleware/projectAccessMiddleware.js";

const router = express.Router();

router.use(authenticate);

/* =========================================================
   COMPANY REPORTS
========================================================= */

router.get(
  "/reports/overview",
  authorize("owner", "admin", "project_manager"),
  getCompanyOverviewReportController
);

/* =========================================================
   PROJECT REPORTS
========================================================= */

const projectReportRoles = [
  "owner",
  "admin",
  "project_manager",
  "site_engineer",
];

router.get(
  "/projects/:projectId/reports/summary",
  authorize(...projectReportRoles),
  authorizeProjectAccess(),
  getProjectSummaryReportController
);

router.get(
  "/projects/:projectId/reports/financial",
  authorize(...projectReportRoles),
  authorizeProjectAccess(),
  getFinancialReportController
);

router.get(
  "/projects/:projectId/reports/tasks",
  authorize(...projectReportRoles),
  authorizeProjectAccess(),
  getTaskProgressReportController
);

router.get(
  "/projects/:projectId/reports/team",
  authorize(...projectReportRoles),
  authorizeProjectAccess(),
  getTeamReportController
);

/* =========================================================
   SAVED REPORTS
========================================================= */

router.post(
  "/reports",
  authorize("owner", "admin", "project_manager"),
  saveReportSnapshotController
);

router.get(
  "/reports",
  authorize("owner", "admin", "project_manager"),
  getSavedReportsController
);

export default router;
