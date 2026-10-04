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
  uploadFinishedImage,
  removeFinishedImage,
} from "../controllers/projectController.js";

import { authenticate, authorize } from "../middleware/authMiddleware.js";
import { authorizeProjectAccess } from "../middleware/projectAccessMiddleware.js";
import { uploadProjectImage, handleProjectImageUploadError } from "../middleware/projectImageUploadMiddleware.js";

const router = express.Router();

router.use(authenticate);

router.post("/", authorize("owner", "admin"), create);
router.get("/", list);

// Keep these routes above /:id.
router.get("/:id/progress", authorizeProjectAccess(), getProgress);
router.post("/:id/progress", authorizeProjectAccess("project_manager"), recordProgress);

router.post("/:id/milestones", authorizeProjectAccess("project_manager"), createMilestone);
router.patch("/:id/milestones/:milestoneId", authorizeProjectAccess("project_manager"), changeMilestoneStatus);

router.post("/:id/finished-image", authorizeProjectAccess("project_manager"), uploadProjectImage, handleProjectImageUploadError, uploadFinishedImage);
router.delete("/:id/finished-image", authorizeProjectAccess("project_manager"), removeFinishedImage);

router.get("/:id", authorizeProjectAccess(), getOne);
router.patch("/:id", authorizeProjectAccess("project_manager"), update);
router.delete("/:id", authorize("owner", "admin"), remove);

export default router;
