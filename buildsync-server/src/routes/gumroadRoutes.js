import express from "express";
import crypto from "node:crypto";
import pool from "../config/database.js";
import { recordGumroadObservation } from "../services/gumroadObservationService.js";
import { fetchVerifiedGumroadSale, validateEnterpriseGumroadSale } from "../services/gumroadService.js";

const router = express.Router();

// Gumroad Ping is a notification, not proof of payment. Always independently
// retrieve the sale using our server-side token before trusting its contents.
// This endpoint intentionally DOES NOT activate subscriptions or create users.
// Enable activation only after buyer-to-company linking and lifecycle tests exist.
router.post("/webhook", express.urlencoded({ extended: false, limit: "100kb" }), async (req, res) => {
  const saleId = String(req.body?.sale_id || "").trim();
  if (!saleId || !/^[a-zA-Z0-9_-]{1,200}$/.test(saleId)) {
    return res.status(400).json({ success: false, message: "Missing or invalid sale identifier." });
  }

  try {
    const sale = await fetchVerifiedGumroadSale(saleId);
    validateEnterpriseGumroadSale(sale);

    // Store a minimal verified event, without persisting the untrusted Ping body
    // or any Gumroad bearer token. Unique event key deduplicates deliveries.
    const eventType = String(req.body?.resource_name || "sale").slice(0, 120);
    const eventId = crypto.createHash("sha256")
      .update(`gumroad:${sale.id}:${eventType}:${sale.refunded}:${sale.chargebacked}`)
      .digest("hex");

    await pool.query(
      `INSERT INTO payment_webhook_events
        (provider, provider_event_id, event_type, provider_reference, signature_verified,
         processing_status, payload, processed_at)
       VALUES ('gumroad',$1,$2,$3,FALSE,'received',$4::jsonb,NULL)
       ON CONFLICT (provider, provider_event_id) DO NOTHING`,
      [eventId, eventType, sale.id, JSON.stringify({
        sale_id: sale.id, product_id: sale.productId,
        buyer_email: sale.email, amount_minor: sale.price, currency: sale.currency,
        subscription_id: sale.subscriptionId, independently_verified: true,
        activation_status: "pending_manual_review",
      })]
    );

    await recordGumroadObservation(pool, sale, eventType);

    // Acknowledgement prevents unnecessary Ping retries; it is NOT an
    // indication that a workspace or subscription has been activated.
    return res.status(200).json({ success: true, recorded: true, activated: false });
  } catch (error) {
    console.error("Gumroad notification verification failed:", error.message);
    if (/NOT_CONFIGURED/.test(error.message)) {
      return res.status(503).json({ success: false, message: "Gumroad integration is not configured." });
    }
    if (/^GUMROAD_(PRODUCT_MISMATCH|CURRENCY_MISMATCH|AMOUNT_MISMATCH|PLAN_MISMATCH|SUBSCRIPTION_REQUIRED|PAYMENT_REVERSED)/.test(error.message)) {
      return res.status(422).json({ success: false, message: "Sale does not qualify for Enterprise activation." });
    }
    return res.status(502).json({ success: false, message: "Could not verify Gumroad sale." });
  }
});

export default router;
