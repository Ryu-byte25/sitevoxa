import express from "express";
import { authenticate, authorize } from "../middleware/authMiddleware.js";
import { requirePlan } from "../middleware/subscriptionMiddleware.js";
import {
  listErp,
  createErp,
  updateErp,
  deleteErp,
  erpSummary,
} from "../controllers/erpController.js";

const router = express.Router();

router.use(authenticate);
router.use(requirePlan("professional"));

const MANAGEMENT_ROLES = ["owner", "admin", "project_manager"];
const ADMIN_ROLES = ["owner", "admin"];
const FIELD_CREATE_RESOURCES = new Set([
  "daily-reports",
  "timesheets",
]);

function authorizeErpWrite(req, res, next) {
  const resource = String(req.params.resource || "").toLowerCase();
  const role = String(req.user?.role?.name || req.user?.role_name || req.user?.role || "").toLowerCase();

  if (MANAGEMENT_ROLES.includes(role)) {
    return next();
  }

  if (role === "site_engineer" && FIELD_CREATE_RESOURCES.has(resource)) {
    return next();
  }

  return res.status(403).json({
    message: "You do not have permission to modify this ERP resource.",
  });
}

router.get("/summary", erpSummary);
router.get("/:resource", listErp);
router.post("/:resource", authorizeErpWrite, createErp);
router.patch("/:resource/:id", authorizeErpWrite, updateErp);
router.delete("/:resource/:id", authorize(...ADMIN_ROLES), deleteErp);

export default router;
