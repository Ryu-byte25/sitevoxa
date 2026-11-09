import crypto from "crypto";
import pool from "../config/database.js";
import { resolvePlanPrice } from "../config/plans.js";
import {
  createPaymentReference,
  initializePaystackTransaction,
  toMinorUnit,
  verifyPaystackTransaction,
  verifyPaystackWebhookSignature,
} from "../services/paystackService.js";
import { ensurePaystackActivation } from "../services/paystackActivationService.js";

function paymentError(res, status, message, code) {
  return res.status(status).json({ success: false, message, code });
}

function normalizeCountryCode(value) {
  const country = String(value || "").trim().toUpperCase();
  return /^[A-Z]{2}$/.test(country) ? country : null;
}

function resolveCheckoutMarket(req) {
  const country = normalizeCountryCode(req.headers["cf-ipcountry"]);

  if (country === "NG") return { market: "nigeria", country, source: "cf-ipcountry" };
  if (country && country !== "XX" && country !== "T1") {
    return { market: "international", country, source: "cf-ipcountry" };
  }

  return { market: "international", country: country || null, source: "fallback" };
}

export function getPricingMarket(req, res) {
  const detected = resolveCheckoutMarket(req);
  return res.json({
    success: true,
    pricing: {
      market: detected.market,
      country: detected.country,
      currency: detected.market === "nigeria" ? "NGN" : "USD",
    },
  });
}

async function activateSubscriptionFromTransaction(client, transaction, providerData) {
  const periodStart = providerData?.paid_at ? new Date(providerData.paid_at) : new Date();
  const periodEnd = new Date(periodStart);
  if (transaction.billing_cycle === "annual") periodEnd.setUTCFullYear(periodEnd.getUTCFullYear() + 1);
  else periodEnd.setUTCMonth(periodEnd.getUTCMonth() + 1);

  await client.query(
    `INSERT INTO subscriptions (
       company_id, plan_id, market, billing_cycle, currency, status,
       provider, provider_customer_code, current_period_start, current_period_end,
       cancel_at_period_end, cancelled_at, updated_at
     ) VALUES ($1,$2,$3,$4,$5,'active','paystack',$6,$7,$8,FALSE,NULL,NOW())
     ON CONFLICT (company_id) DO UPDATE SET
       plan_id = EXCLUDED.plan_id,
       market = EXCLUDED.market,
       billing_cycle = EXCLUDED.billing_cycle,
       currency = EXCLUDED.currency,
       status = 'active',
       provider = 'paystack',
       provider_customer_code = EXCLUDED.provider_customer_code,
       current_period_start = EXCLUDED.current_period_start,
       current_period_end = EXCLUDED.current_period_end,
       cancel_at_period_end = FALSE,
       cancelled_at = NULL,
       updated_at = NOW()`,
    [transaction.company_id, transaction.plan_id, transaction.market, transaction.billing_cycle, transaction.currency, providerData?.customer?.customer_code || null, periodStart, periodEnd]
  );

  await client.query(
    `UPDATE payment_transactions SET status = 'successful', provider_transaction_id = $2, paid_at = COALESCE($3, NOW()), provider_payload = $4::jsonb, updated_at = NOW() WHERE id = $1`,
    [transaction.id, providerData?.id ? String(providerData.id) : null, providerData?.paid_at || null, JSON.stringify(providerData || {})]
  );
}

async function validateSuccessfulProviderPayment(transaction, providerData) {
  return providerData?.status === "success" && providerData?.reference === transaction.provider_reference && String(providerData?.currency || "").toUpperCase() === transaction.currency && Number(providerData?.amount) === Number(transaction.amount_minor);
}

export async function initializePublicCheckout(req, res) {
  const client = await pool.connect();
  let transactionId = null;
  try {
    const { email, companyName, planId, billingCycle } = req.body || {};
    const normalizedEmail = String(email || "").trim().toLowerCase();
    if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(normalizedEmail)) {
      return paymentError(res, 400, "A valid email address is required.", "EMAIL_REQUIRED");
    }
    const detectedMarket = resolveCheckoutMarket(req);
    let resolved;
    try { resolved = resolvePlanPrice({ planId, market: detectedMarket.market, billingCycle }); }
    catch (error) { return paymentError(res, 400, "Invalid plan or billing cycle.", error.message); }

    const amountMinor = toMinorUnit(resolved.amount);
    const reference = createPaymentReference();
    const callbackUrl = process.env.PAYSTACK_CALLBACK_URL || `${process.env.CLIENT_URL || process.env.FRONTEND_URL || "http://localhost:5173"}/payment-success`;

    await client.query("BEGIN");
    const planResult = await client.query("SELECT id FROM subscription_plans WHERE code=$1 AND is_active=TRUE LIMIT 1",[resolved.planId]);
    if (!planResult.rows[0]) { await client.query("ROLLBACK"); return paymentError(res,400,"This subscription plan is unavailable.","PLAN_UNAVAILABLE"); }

    const company = await client.query(
      "INSERT INTO companies (name,email) VALUES ($1,$2) RETURNING id,name,email",
      [String(companyName || "SiteVoxa Workspace").trim().slice(0,180) || "SiteVoxa Workspace", normalizedEmail]
    );
    const inserted = await client.query(
      `INSERT INTO payment_transactions
       (company_id,plan_id,provider,provider_reference,market,billing_cycle,currency,amount_minor,status,customer_email)
       VALUES ($1,$2,'paystack',$3,$4,$5,$6,$7,'initialized',$8) RETURNING id`,
      [company.rows[0].id,planResult.rows[0].id,reference,resolved.market,resolved.billingCycle,resolved.currency,amountMinor,normalizedEmail]
    );
    transactionId = inserted.rows[0].id;
    await client.query("COMMIT");

    const paystack = await initializePaystackTransaction({
      email: normalizedEmail, amountMinor, currency: resolved.currency, reference, callbackUrl,
      metadata: { sitevoxaTransactionId: transactionId, companyId: company.rows[0].id, planId: resolved.planId, market: resolved.market, billingCycle: resolved.billingCycle }
    });
    return res.status(201).json({success:true,checkout:{
      reference, authorizationUrl:paystack.authorization_url, accessCode:paystack.access_code,
      plan:resolved.planName, market:resolved.market,billingCycle:resolved.billingCycle,currency:resolved.currency,amount:resolved.amount
    }});
  } catch(error) {
    try { await client.query("ROLLBACK"); } catch {}
    if (transactionId) await pool.query("UPDATE payment_transactions SET status='failed',updated_at=NOW() WHERE id=$1 AND status='initialized'",[transactionId]).catch(()=>{});
    console.error("Public Paystack checkout error:",error);
    return paymentError(res,502,"Unable to start checkout right now.","CHECKOUT_INITIALIZATION_FAILED");
  } finally { client.release(); }
}

export async function verifyPublicCheckout(req, res) {
  try {
    const reference = String(req.params.reference || "").trim();
    if (!reference) return paymentError(res,400,"Payment reference is required.","REFERENCE_REQUIRED");
    const result = await pool.query(
      "SELECT pt.*,sp.code AS plan_code FROM payment_transactions pt JOIN subscription_plans sp ON sp.id=pt.plan_id WHERE pt.provider='paystack' AND pt.provider_reference=$1 LIMIT 1",
      [reference]
    );
    const transaction = result.rows[0];
    if (!transaction) return paymentError(res,404,"Payment transaction not found.","PAYMENT_NOT_FOUND");

    let providerData = null;
    if (transaction.status !== "successful") {
      providerData = await verifyPaystackTransaction(reference);
      if (!await validateSuccessfulProviderPayment(transaction,providerData)) {
        return res.status(202).json({success:false,message:"Payment has not been verified as successful.",payment:{reference,status:providerData?.status||transaction.status}});
      }
      const client = await pool.connect();
      try { await client.query("BEGIN"); await activateSubscriptionFromTransaction(client,transaction,providerData); await client.query("COMMIT"); }
      catch(error){ await client.query("ROLLBACK").catch(()=>{}); throw error; }
      finally { client.release(); }
    } else {
      const payload = transaction.provider_payload;
      providerData = typeof payload === "string" ? JSON.parse(payload) : payload;
    }

    const fresh = (await pool.query("SELECT * FROM payment_transactions WHERE id=$1",[transaction.id])).rows[0];
    const activation = await ensurePaystackActivation({transaction:fresh,providerData});
    return res.json({success:true,payment:{reference,status:"successful"},activation});
  } catch(error) {
    console.error("Public Paystack verification error:",error);
    return paymentError(res,502,"Unable to verify payment right now.","PAYMENT_VERIFICATION_FAILED");
  }
}

export async function initializeCheckout(req, res) {
  const client = await pool.connect();
  let transactionId = null;
  try {
    const { planId, billingCycle } = req.body || {};
    const detectedMarket = resolveCheckoutMarket(req);
    let resolved;
    try {
      resolved = resolvePlanPrice({ planId, market: detectedMarket.market, billingCycle });
    } catch (error) {
      return paymentError(res, 400, "Invalid plan or billing cycle.", error.message);
    }
    const amountMinor = toMinorUnit(resolved.amount);
    const reference = createPaymentReference();
    const callbackUrl = process.env.PAYSTACK_CALLBACK_URL || null;
    await client.query("BEGIN");
    const planResult = await client.query(`SELECT id FROM subscription_plans WHERE code = $1 AND is_active = TRUE LIMIT 1`, [resolved.planId]);
    if (!planResult.rows[0]) {
      await client.query("ROLLBACK");
      return paymentError(res, 400, "This subscription plan is unavailable.", "PLAN_UNAVAILABLE");
    }
    const inserted = await client.query(
      `INSERT INTO payment_transactions (company_id, plan_id, provider, provider_reference, market, billing_cycle, currency, amount_minor, status, customer_email) VALUES ($1,$2,'paystack',$3,$4,$5,$6,$7,'initialized',$8) RETURNING id`,
      [req.user.companyId, planResult.rows[0].id, reference, resolved.market, resolved.billingCycle, resolved.currency, amountMinor, req.user.email]
    );
    transactionId = inserted.rows[0].id;
    await client.query("COMMIT");
    const paystack = await initializePaystackTransaction({
      email: req.user.email, amountMinor, currency: resolved.currency, reference, callbackUrl,
      metadata: { sitevoxaTransactionId: transactionId, companyId: req.user.companyId, planId: resolved.planId, market: resolved.market, billingCycle: resolved.billingCycle, pricingCountry: detectedMarket.country, pricingSource: detectedMarket.source },
    });
    return res.status(201).json({ success: true, checkout: { reference, authorizationUrl: paystack.authorization_url, accessCode: paystack.access_code, plan: resolved.planName, market: resolved.market, billingCycle: resolved.billingCycle, currency: resolved.currency, amount: resolved.amount } });
  } catch (error) {
    try { await client.query("ROLLBACK"); } catch {}
    if (transactionId) await pool.query(`UPDATE payment_transactions SET status = 'failed', updated_at = NOW() WHERE id = $1 AND status = 'initialized'`, [transactionId]).catch(() => {});
    console.error("Initialize checkout error:", error);
    return paymentError(res, 502, "Unable to start checkout right now.", "CHECKOUT_INITIALIZATION_FAILED");
  } finally { client.release(); }
}

export async function verifyCheckout(req, res) {
  try {
    const reference = String(req.params.reference || "").trim();
    if (!reference) return paymentError(res, 400, "Payment reference is required.", "REFERENCE_REQUIRED");
    const result = await pool.query(`SELECT pt.*, sp.code AS plan_code FROM payment_transactions pt JOIN subscription_plans sp ON sp.id = pt.plan_id WHERE pt.provider = 'paystack' AND pt.provider_reference = $1 AND pt.company_id = $2 LIMIT 1`, [reference, req.user.companyId]);
    const transaction = result.rows[0];
    if (!transaction) return paymentError(res, 404, "Payment transaction not found.", "PAYMENT_NOT_FOUND");
    if (transaction.status === "successful") return res.json({ success: true, payment: { reference, status: "successful" } });
    const providerData = await verifyPaystackTransaction(reference);
    const valid = await validateSuccessfulProviderPayment(transaction, providerData);
    if (!valid) return res.status(202).json({ success: false, message: "Payment has not been verified as successful.", payment: { reference, status: providerData?.status || transaction.status } });
    const client = await pool.connect();
    try { await client.query("BEGIN"); await activateSubscriptionFromTransaction(client, transaction, providerData); await client.query("COMMIT"); }
    catch (error) { await client.query("ROLLBACK"); throw error; }
    finally { client.release(); }
    return res.json({ success: true, payment: { reference, status: "successful" } });
  } catch (error) {
    console.error("Verify checkout error:", error);
    return paymentError(res, 502, "Unable to verify payment right now.", "PAYMENT_VERIFICATION_FAILED");
  }
}

export async function handlePaystackWebhook(req, res) {
  const signature = req.headers["x-paystack-signature"];
  if (!verifyPaystackWebhookSignature(req.rawBody, signature)) return res.status(401).json({ success: false, message: "Invalid webhook signature." });
  const event = req.body;
  const providerReference = event?.data?.reference || null;
  const providerEventId = crypto.createHash("sha256").update(`${event?.event || "unknown"}:${providerReference || "none"}:${signature}`).digest("hex");
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const eventInsert = await client.query(`INSERT INTO payment_webhook_events (provider, provider_event_id, event_type, provider_reference, signature_verified, processing_status, payload) VALUES ('paystack',$1,$2,$3,TRUE,'received',$4::jsonb) ON CONFLICT (provider, provider_event_id) DO NOTHING RETURNING id`, [providerEventId, event?.event || "unknown", providerReference, JSON.stringify(event || {})]);
    if (!eventInsert.rows[0]) { await client.query("COMMIT"); return res.sendStatus(200); }
    if (event?.event !== "charge.success" || !providerReference) {
      await client.query(`UPDATE payment_webhook_events SET processing_status = 'ignored', processed_at = NOW() WHERE id = $1`, [eventInsert.rows[0].id]);
      await client.query("COMMIT"); return res.sendStatus(200);
    }
    const transactionResult = await client.query(`SELECT * FROM payment_transactions WHERE provider = 'paystack' AND provider_reference = $1 FOR UPDATE`, [providerReference]);
    const transaction = transactionResult.rows[0];
    if (!transaction) {
      await client.query(`UPDATE payment_webhook_events SET processing_status = 'ignored', error_message = 'Transaction not found', processed_at = NOW() WHERE id = $1`, [eventInsert.rows[0].id]);
      await client.query("COMMIT"); return res.sendStatus(200);
    }
    const valid = await validateSuccessfulProviderPayment(transaction, event.data);
    if (!valid) {
      await client.query(`UPDATE payment_webhook_events SET processing_status = 'failed', error_message = 'Reference, amount, currency or payment status mismatch', processed_at = NOW() WHERE id = $1`, [eventInsert.rows[0].id]);
      await client.query("COMMIT"); return res.sendStatus(200);
    }
    if (transaction.status !== "successful") await activateSubscriptionFromTransaction(client, transaction, event.data);
    await client.query(`UPDATE payment_webhook_events SET processing_status = 'processed', processed_at = NOW() WHERE id = $1`, [eventInsert.rows[0].id]);
    await client.query("COMMIT");
    const refreshed = (await pool.query("SELECT * FROM payment_transactions WHERE id=$1",[transaction.id])).rows[0];
    try { await ensurePaystackActivation({ transaction: refreshed, providerData: event.data }); }
    catch (activationError) { console.error("Paystack activation provisioning after webhook:", activationError.message); }
    return res.sendStatus(200);
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    console.error("Paystack webhook error:", error);
    return res.sendStatus(500);
  } finally { client.release(); }
}
