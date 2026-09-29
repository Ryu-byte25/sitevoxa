import express from "express";
import {
  getTendersController, getTenderSummaryController, getTenderByIdController,
  createTenderController, updateTenderController, changeTenderStatusController,
  getTenderActivitiesController, deleteTenderController,
} from "../controllers/tenderController.js";
import { authenticate } from "../middleware/authMiddleware.js";
import { requirePlan } from "../middleware/subscriptionMiddleware.js";

const router = express.Router();
router.use(authenticate);
router.use(requirePlan("professional"));
router.get("/", getTendersController);
router.post("/", createTenderController);
router.get("/summary", getTenderSummaryController);
router.get("/:tenderId", getTenderByIdController);
router.patch("/:tenderId", updateTenderController);
router.delete("/:tenderId", deleteTenderController);
router.patch("/:tenderId/status", changeTenderStatusController);
router.get("/:tenderId/activities", getTenderActivitiesController);
export default router;
