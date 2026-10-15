import { validGumroadId } from "../services/gumroadBilling.js";
import express from "express";
import pool from "../config/database.js";
import { authenticate, authorize } from "../middleware/authMiddleware.js";
import { fetchVerifiedGumroadSale, validateEnterpriseGumroadSale } from "../services/gumroadService.js";

const router = express.Router();
router.use(authenticate, authorize("owner"));

// Buyer must first create/login to a demo company as its owner.
// This records a pending claim only: it never activates a subscription.
// An operator must review it before any invitation or paid entitlement.
router.post("/claim", async (req, res) => {
  const saleId = String(req.body?.saleId || "").trim();
  if (!validGumroadId(saleId)) {
    return res.status(400).json({ success: false, message: "A valid sale ID is required." });
  }
  try {
    const sale = await fetchVerifiedGumroadSale(saleId);
    validateEnterpriseGumroadSale(sale);
    if (sale.email !== String(req.user.email || "").trim().toLowerCase()) {
      return res.status(403).json({ success: false, message: "Purchase email must match the signed-in company owner." });
    }
    if (!sale.subscriptionId) {
      return res.status(422).json({ success: false, message: "A verified Gumroad membership subscription is required." });
    }
    const result = await pool.query(
      `INSERT INTO gumroad_purchase_claims
        (sale_id, company_id, claimed_by, buyer_email, product_id, amount_minor, currency, subscription_id)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
       ON CONFLICT (sale_id) DO NOTHING RETURNING id, status`,
      [sale.id, req.user.companyId, req.user.id, sale.email, sale.productId, sale.price, sale.currency.toUpperCase(), sale.subscriptionId]
    );
    if (!result.rows[0]) {
      const existing = await pool.query(
        "SELECT company_id, claimed_by, status FROM gumroad_purchase_claims WHERE sale_id = $1",
        [sale.id]
      );
      const claim = existing.rows[0];
      if (claim?.company_id === req.user.companyId && claim?.claimed_by === req.user.id) {
        return res.json({ success: true, status: claim.status, activated: false });
      }
      return res.status(409).json({ success: false, message: "This purchase is already associated with another account." });
    }
    return res.status(202).json({ success: true, status: "pending_review", activated: false });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({ success: false, message: "This membership is already linked to another account." });
    }
    console.error("Gumroad claim failed:", error.message);
    if (error.message.includes("NOT_CONFIGURED")) {
      return res.status(503).json({ success: false, message: "Purchase verification is not configured." });
    }
    if (/GUMROAD_(PRODUCT_MISMATCH|AMOUNT_MISMATCH|PLAN_MISMATCH|SUBSCRIPTION_REQUIRED|CURRENCY_MISMATCH|PAYMENT_REVERSED)/.test(error.message)) {
      return res.status(422).json({ success: false, message: "This purchase is not eligible." });
    }
    return res.status(502).json({ success: false, message: "Unable to verify this purchase." });
  }
});

export default router;

