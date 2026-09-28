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

import {
  authenticate,
  authorize,
} from "../middleware/authMiddleware.js";

const router = express.Router();

/*
|--------------------------------------------------------------------------
| AUTHENTICATION
|--------------------------------------------------------------------------
*/

router.use(authenticate);

/*
|--------------------------------------------------------------------------
| PROCUREMENT SUMMARY
|--------------------------------------------------------------------------
*/

router.get(
  "/summary",
  getProcurementSummaryController
);

/*
|--------------------------------------------------------------------------
| PURCHASE REQUESTS
|--------------------------------------------------------------------------
*/

router.get(
  "/requests",
  listPurchaseRequestsController
);

router.post(
  "/requests",
  createPurchaseRequestController
);

router.get(
  "/requests/:purchaseRequestId",
  getPurchaseRequestController
);

router.patch(
  "/requests/:purchaseRequestId",
  updatePurchaseRequestController
);

/*
|--------------------------------------------------------------------------
| PURCHASE REQUEST WORKFLOW
|--------------------------------------------------------------------------
*/

router.post(
  "/requests/:purchaseRequestId/submit",
  submitPurchaseRequestController
);

router.post(
  "/requests/:purchaseRequestId/approve",
  authorize(
    "owner",
    "admin",
    "project_manager"
  ),
  approvePurchaseRequestController
);

router.post(
  "/requests/:purchaseRequestId/reject",
  authorize(
    "owner",
    "admin",
    "project_manager"
  ),
  rejectPurchaseRequestController
);

/*
|--------------------------------------------------------------------------
| PURCHASE ORDERS
|--------------------------------------------------------------------------
*/

router.get(
  "/orders",
  listPurchaseOrdersController
);

router.get(
  "/orders/:purchaseOrderId",
  getPurchaseOrderController
);

/*
|--------------------------------------------------------------------------
| CREATE PURCHASE ORDER FROM APPROVED REQUEST
|--------------------------------------------------------------------------
*/

router.post(
  "/requests/:purchaseRequestId/purchase-order",
  authorize(
    "owner",
    "admin",
    "project_manager"
  ),
  createPurchaseOrderFromRequestController
);

/*
|--------------------------------------------------------------------------
| GOODS RECEIPTS
|--------------------------------------------------------------------------
*/

router.get(
  "/receipts",
  listGoodsReceiptsController
);

router.post(
  "/orders/:purchaseOrderId/receive",
  authorize(
    "owner",
    "admin",
    "project_manager"
  ),
  receivePurchaseOrderController
);

export default router;