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
  authorizeProject,
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(authenticate);


/* =========================================================
   COMPANY REPORTS
========================================================= */

router.get(
  "/reports/overview",
  authorize(
    "owner",
    "admin",
    "project_manager"
  ),
  getCompanyOverviewReportController
);


/* =========================================================
   PROJECT REPORTS
========================================================= */

router.get(
  "/projects/:projectId/reports/summary",
  authorize(
    "owner",
    "admin",
    "project_manager",
    "site_engineer"
  ),
  authorizeProject(),
  getProjectSummaryReportController
);


router.get(
  "/projects/:projectId/reports/financial",
  authorize(
    "owner",
    "admin",
    "project_manager",
    "site_engineer"
  ),
  authorizeProject(),
  getFinancialReportController
);


router.get(
  "/projects/:projectId/reports/tasks",
  authorize(
    "owner",
    "admin",
    "project_manager",
    "site_engineer"
  ),
  authorizeProject(),
  getTaskProgressReportController
);


router.get(
  "/projects/:projectId/reports/team",
  authorize(
    "owner",
    "admin",
    "project_manager",
    "site_engineer"
  ),
  authorizeProject(),
  getTeamReportController
);


/* =========================================================
   SAVED REPORTS
========================================================= */

router.post(
  "/reports",
  authorize(
    "owner",
    "admin",
    "project_manager"
  ),
  saveReportSnapshotController
);


router.get(
  "/reports",
  authorize(
    "owner",
    "admin",
    "project_manager"
  ),
  getSavedReportsController
);


export default router;