import express from "express";

import {
  createTaskController,
  getProjectTasksController,
  getTaskController,
  updateTaskController,
  deleteTaskController,
} from "../controllers/taskController.js";

import { authenticate } from "../middleware/authMiddleware.js";

const router = express.Router();

/*
|--------------------------------------------------------------------------
| Authentication
|--------------------------------------------------------------------------
| Every task endpoint requires an authenticated user.
|--------------------------------------------------------------------------
*/

router.use(authenticate);

/*
|--------------------------------------------------------------------------
| Create task
|--------------------------------------------------------------------------
*/

router.post(
  "/projects/:projectId/tasks",
  createTaskController
);

/*
|--------------------------------------------------------------------------
| Get all project tasks
|--------------------------------------------------------------------------
*/

router.get(
  "/projects/:projectId/tasks",
  getProjectTasksController
);

/*
|--------------------------------------------------------------------------
| Get single task
|--------------------------------------------------------------------------
*/

router.get(
  "/projects/:projectId/tasks/:taskId",
  getTaskController
);

/*
|--------------------------------------------------------------------------
| Update task
|--------------------------------------------------------------------------
*/

router.patch(
  "/projects/:projectId/tasks/:taskId",
  updateTaskController
);

/*
|--------------------------------------------------------------------------
| Delete task
|--------------------------------------------------------------------------
*/

router.delete(
  "/projects/:projectId/tasks/:taskId",
  deleteTaskController
);

export default router;