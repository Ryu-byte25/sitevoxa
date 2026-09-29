import express from "express";
import { authenticate, authorize } from "../middleware/authMiddleware.js";
import {
  getPricingMarket,
  handlePaystackWebhook,
  initializeCheckout,
  verifyCheckout,
} from "../controllers/paymentController.js";

const router = express.Router();

// Public, read-only pricing context. The server determines the visitor's market.
router.get("/market", getPricingMarket);

// Paystack calls this route directly. Signature verification happens in the controller.
router.post("/webhook", handlePaystackWebhook);

// Only company owners/admins may start or verify company subscription checkout.
router.post("/checkout", authenticate, authorize("owner", "admin"), initializeCheckout);
router.get("/verify/:reference", authenticate, authorize("owner", "admin"), verifyCheckout);

export default router;
