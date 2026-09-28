import express from "express";

import {
  create,
  list,
  getOne,
  update,
  remove,
  getProgress,
  recordProgress,
  createMilestone,
  changeMilestoneStatus,
} from "../controllers/projectController.js";

import {
  authenticate,
  authorize,
  authorizeProject,
} from "../middleware/authMiddleware.js";

const router = express.Router();

/*
|--------------------------------------------------------------------------
| Authentication
|--------------------------------------------------------------------------
*/

router.use(authenticate);

/*
|--------------------------------------------------------------------------
| CREATE PROJECT
|--------------------------------------------------------------------------
*/

router.post(
  "/",
  authorize(
    "owner",
    "admin"
  ),
  create
);

/*
|--------------------------------------------------------------------------
| LIST COMPANY PROJECTS
|--------------------------------------------------------------------------
*/

router.get(
  "/",
  list
);

/*
|--------------------------------------------------------------------------
| PROJECT PROGRESS
|--------------------------------------------------------------------------
|
| These routes MUST remain above /:id.
|
*/

router.get(
  "/:id/progress",
  authorizeProject(),
  getProgress
);

router.post(
  "/:id/progress",
  authorizeProject(
    "project_manager"
  ),
  recordProgress
);

/*
|--------------------------------------------------------------------------
| PROJECT MILESTONES
|--------------------------------------------------------------------------
*/

router.post(
  "/:id/milestones",
  authorizeProject(
    "project_manager"
  ),
  createMilestone
);

router.patch(
  "/:id/milestones/:milestoneId",
  authorizeProject(
    "project_manager"
  ),
  changeMilestoneStatus
);

/*
|--------------------------------------------------------------------------
| GET SINGLE PROJECT
|--------------------------------------------------------------------------
*/

router.get(
  "/:id",
  authorizeProject(),
  getOne
);

/*
|--------------------------------------------------------------------------
| UPDATE PROJECT
|--------------------------------------------------------------------------
*/

router.patch(
  "/:id",
  authorizeProject(
    "project_manager"
  ),
  update
);

/*
|--------------------------------------------------------------------------
| DELETE PROJECT
|--------------------------------------------------------------------------
*/

router.delete(
  "/:id",
  authorize(
    "owner",
    "admin"
  ),
  remove
);

export default router;