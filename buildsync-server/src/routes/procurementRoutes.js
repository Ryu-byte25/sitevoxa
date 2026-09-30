import express from "express";
import {
  getProcurementSummaryController,
  listPurchaseRequestsController,
  getPurchaseRequestController,
  createPurchaseRequestController,
  updatePurchaseRequestController,
  submitPurchaseRequestController,
  approvePurchaseRequestController,
  rejectPurchaseRequestController,
  listPurchaseOrdersController,
  getPurchaseOrderController,
  createPurchaseOrderFromRequestController,
  listGoodsReceiptsController,
  receivePurchaseOrderController,
} from "../controllers/procurementController.js";
import { authenticate, authorize } from "../middleware/authMiddleware.js";
import { requirePlan } from "../middleware/subscriptionMiddleware.js";

const router = express.Router();
router.use(authenticate);
router.use(requirePlan("professional"));

const REQUEST_ROLES = ["owner", "admin", "project_manager", "site_engineer"];
const APPROVAL_ROLES = ["owner", "admin", "project_manager"];

router.get("/summary", getProcurementSummaryController);
router.get("/requests", listPurchaseRequestsController);
router.post("/requests", authorize(...REQUEST_ROLES), createPurchaseRequestController);
router.get("/requests/:purchaseRequestId", getPurchaseRequestController);
router.patch("/requests/:purchaseRequestId", authorize(...REQUEST_ROLES), updatePurchaseRequestController);
router.post("/requests/:purchaseRequestId/submit", authorize(...REQUEST_ROLES), submitPurchaseRequestController);
router.post("/requests/:purchaseRequestId/approve", authorize(...APPROVAL_ROLES), approvePurchaseRequestController);
router.post("/requests/:purchaseRequestId/reject", authorize(...APPROVAL_ROLES), rejectPurchaseRequestController);

router.get("/orders", listPurchaseOrdersController);
router.get("/orders/:purchaseOrderId", getPurchaseOrderController);
router.post(
  "/requests/:purchaseRequestId/purchase-order",
  authorize(...APPROVAL_ROLES),
  createPurchaseOrderFromRequestController
);

router.get("/receipts", listGoodsReceiptsController);
router.post(
  "/orders/:purchaseOrderId/receive",
  authorize(...APPROVAL_ROLES),
  receivePurchaseOrderController
);

export default router;
