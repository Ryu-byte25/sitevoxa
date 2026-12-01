import express from "express";
import {
  getWorkersController,
  getWorkerSummaryController,
  getMyWorkerProjectsController,
  getMyWorkerTasksController,
  getAvailableWorkerMembersController,
  getWorkerController,
  createWorkerController,
  updateWorkerController,
  deleteWorkerController,
} from "../controllers/workerController.js";
import { authenticate, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();
router.use(authenticate);

// Directory visibility is available to operational company roles. Worker
// mutations are management actions and are deliberately more restrictive.
router.get("/me/projects", authorize("worker"), getMyWorkerProjectsController);
router.get("/me/tasks", authorize("worker"), getMyWorkerTasksController);
router.get("/summary", authorize("owner", "admin", "project_manager", "site_engineer"), getWorkerSummaryController);
router.get("/available-members", authorize("owner", "admin", "project_manager"), getAvailableWorkerMembersController);
router.get("/", authorize("owner", "admin", "project_manager", "site_engineer"), getWorkersController);
router.get("/:workerId", authorize("owner", "admin", "project_manager", "site_engineer"), getWorkerController);
router.post("/", authorize("owner", "admin", "project_manager"), createWorkerController);
router.patch("/:workerId", authorize("owner", "admin", "project_manager"), updateWorkerController);
router.delete("/:workerId", authorize("owner", "admin"), deleteWorkerController);

export default router;
