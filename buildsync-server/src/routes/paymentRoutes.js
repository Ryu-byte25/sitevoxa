import express from "express";
import { authenticate, authorize } from "../middleware/authMiddleware.js";
import {
  getPricingMarket,
  handlePaystackWebhook,
  initializeCheckout,
  verifyCheckout,
  initializePublicCheckout,
  verifyPublicCheckout,
} from "../controllers/paymentController.js";
import {
  getCurrentSubscription,
  getPaymentHistory,
} from "../controllers/subscriptionController.js";

const router = express.Router();

router.get("/market", getPricingMarket);
router.post("/webhook", handlePaystackWebhook);
router.post("/public/checkout", initializePublicCheckout);
router.get("/public/verify/:reference", verifyPublicCheckout);

router.get("/subscription", authenticate, getCurrentSubscription);
router.get("/history", authenticate, authorize("owner", "admin"), getPaymentHistory);
router.post("/checkout", authenticate, authorize("owner", "admin"), initializeCheckout);
router.get("/verify/:reference", authenticate, authorize("owner", "admin"), verifyCheckout);

export default router;
