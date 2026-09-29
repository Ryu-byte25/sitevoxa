import express from "express";
import { authenticate, authorize } from "../middleware/authMiddleware.js";
import {
  getPricingMarket,
  handlePaystackWebhook,
  initializeCheckout,
  verifyCheckout,
} from "../controllers/paymentController.js";
import {
  getCurrentSubscription,
  getPaymentHistory,
} from "../controllers/subscriptionController.js";

const router = express.Router();

router.get("/market", getPricingMarket);
router.post("/webhook", handlePaystackWebhook);

router.get("/subscription", authenticate, getCurrentSubscription);
router.get("/history", authenticate, authorize("owner", "admin"), getPaymentHistory);
router.post("/checkout", authenticate, authorize("owner", "admin"), initializeCheckout);
router.get("/verify/:reference", authenticate, authorize("owner", "admin"), verifyCheckout);

export default router;
