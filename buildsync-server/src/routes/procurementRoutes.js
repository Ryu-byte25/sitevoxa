import express from "express";
import {
  getProcurementSummaryController, listPurchaseRequestsController, getPurchaseRequestController,
  createPurchaseRequestController, updatePurchaseRequestController, submitPurchaseRequestController,
  approvePurchaseRequestController, rejectPurchaseRequestController, listPurchaseOrdersController,
  getPurchaseOrderController, createPurchaseOrderFromRequestController, listGoodsReceiptsController,
  receivePurchaseOrderController,
} from "../controllers/procurementController.js";
import { authenticate, authorize } from "../middleware/authMiddleware.js";
import { requirePlan } from "../middleware/subscriptionMiddleware.js";

const router = express.Router();
router.use(authenticate);
router.use(requirePlan("professional"));

router.get("/summary", getProcurementSummaryController);
router.get("/requests", listPurchaseRequestsController);
router.post("/requests", createPurchaseRequestController);
router.get("/requests/:purchaseRequestId", getPurchaseRequestController);
router.patch("/requests/:purchaseRequestId", updatePurchaseRequestController);
router.post("/requests/:purchaseRequestId/submit", submitPurchaseRequestController);
router.post("/requests/:purchaseRequestId/approve", authorize("owner", "admin", "project_manager"), approvePurchaseRequestController);
router.post("/requests/:purchaseRequestId/reject", authorize("owner", "admin", "project_manager"), rejectPurchaseRequestController);
router.get("/orders", listPurchaseOrdersController);
router.get("/orders/:purchaseOrderId", getPurchaseOrderController);
router.post("/requests/:purchaseRequestId/purchase-order", authorize("owner", "admin", "project_manager"), createPurchaseOrderFromRequestController);
router.get("/receipts", listGoodsReceiptsController);
router.post("/orders/:purchaseOrderId/receive", authorize("owner", "admin", "project_manager"), receivePurchaseOrderController);

export default router;
