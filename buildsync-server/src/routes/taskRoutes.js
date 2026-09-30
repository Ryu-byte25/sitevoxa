import express from "express";

import {
  createTaskController,
  getProjectTasksController,
  getTaskController,
  updateTaskController,
  deleteTaskController,
} from "../controllers/taskController.js";
import { authenticate, authorize } from "../middleware/authMiddleware.js";
import { authorizeProjectAccess } from "../middleware/projectAccessMiddleware.js";

const router = express.Router();
router.use(authenticate);

// Reading tasks follows project visibility. Workers may read tasks only when
// they are assigned to the project through project_members.
const taskReaders = ["owner", "admin", "project_manager", "site_engineer", "worker"];

router.get(
  "/projects/:projectId/tasks",
  authorize(...taskReaders),
  authorizeProjectAccess(),
  getProjectTasksController
);
router.get(
  "/projects/:projectId/tasks/:taskId",
  authorize(...taskReaders),
  authorizeProjectAccess(),
  getTaskController
);

// Project managers and company admins manage the task plan. Site engineers
// can create/update field tasks on projects they are assigned to.
router.post(
  "/projects/:projectId/tasks",
  authorize("owner", "admin", "project_manager", "site_engineer"),
  authorizeProjectAccess("site_engineer"),
  createTaskController
);
router.patch(
  "/projects/:projectId/tasks/:taskId",
  authorize("owner", "admin", "project_manager", "site_engineer", "worker"),
  authorizeProjectAccess(),
  updateTaskController
);

// Destructive task management stays with company/project leadership.
router.delete(
  "/projects/:projectId/tasks/:taskId",
  authorize("owner", "admin", "project_manager"),
  authorizeProjectAccess("project_manager"),
  deleteTaskController
);

export default router;
