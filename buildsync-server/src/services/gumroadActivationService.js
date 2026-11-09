import crypto from "node:crypto";
import pool from "../config/database.js";
import { fetchVerifiedGumroadSubscriber } from "./gumroadSubscriberService.js";
import { fetchVerifiedGumroadSale, validateEnterpriseGumroadSale } from "./gumroadService.js";
import { billingSnapshot } from "./gumroadBilling.js";
import { billingCycle } from "./gumroadSyncService.js";
import { sendGumroadActivationEmail } from "./emailService.js";

const APP_URL = String(process.env.SITEVOXA_APP_URL || "https://app.sitevoxa.com").replace(/\/$/, "");

function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}
function createRawToken() {
  return crypto.randomBytes(32).toString("base64url");
}

export async function provisionGumroadActivation({
  sale, db = pool, fetchSubscriber = fetchVerifiedGumroadSubscriber,
  fetchSale = fetchVerifiedGumroadSale,
  productId = process.env.GUMROAD_ENTERPRISE_PRODUCT_ID, now = new Date(),
} = {}) {
  if (!sale?.subscriptionId) throw new Error("GUMROAD_SUBSCRIPTION_REQUIRED");

  const subscriber = await fetchSubscriber(sale.subscriptionId);
  if (!Array.isArray(subscriber.purchase_ids) || subscriber.purchase_ids.length > 1000) {
    throw new Error("GUMROAD_PURCHASE_LIMIT");
  }
  const sales = [];
  for (const id of subscriber.purchase_ids) sales.push(await fetchSale(id));
  const state = billingSnapshot(subscriber, sales, { productId, now });
  if (!["active", "past_due"].includes(state.status)) throw new Error("GUMROAD_PURCHASE_NOT_ACTIVE");

  const primarySale = sales.find((item) => item.id === sale.id) || sale;
  validateEnterpriseGumroadSale(primarySale, { productId });

  const client = await db.connect();
  let activation;
  let shouldSendEmail = false;

  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", [
      `gumroad:activation:${sale.subscriptionId}`,
    ]);

    const existing = await client.query(
      `SELECT t.*, c.name AS company_name
         FROM gumroad_activation_tokens t
         JOIN companies c ON c.id=t.company_id
        WHERE t.subscription_id=$1 LIMIT 1`,
      [sale.subscriptionId]
    );

    if (existing.rows[0]) {
      activation = existing.rows[0];
      await client.query("COMMIT");
    } else {
      const plan = await client.query(
        `SELECT id FROM subscription_plans
          WHERE code='enterprise' AND is_active=TRUE LIMIT 1`
      );
      if (!plan.rows[0]) throw new Error("ENTERPRISE_PLAN_NOT_CONFIGURED");

      const company = await client.query(
        `INSERT INTO companies (name, email)
         VALUES ($1,$2) RETURNING id,name,email`,
        ["SiteVoxa Workspace", state.email]
      );

      const subscription = await client.query(
        `INSERT INTO subscriptions
          (company_id,plan_id,market,billing_cycle,currency,status,provider,
           provider_subscription_code,current_period_start,current_period_end,
           cancel_at_period_end,cancelled_at,payment_failed_at,provider_status,
           provider_access_ends_at,provider_verified_at)
         VALUES ($1,$2,'international',$3,'USD',$4,'gumroad',$5,$6,$7,
                 $8,$9,$10,$11,$12,NOW())
         RETURNING id`,
        [company.rows[0].id, plan.rows[0].id, billingCycle(state.recurrence),
          state.status, sale.subscriptionId, state.periodStart, state.periodEnd,
          state.cancelAtPeriodEnd, state.cancelledAt, state.failedAt,
          state.providerStatus, state.accessEndsAt]
      );

      await client.query(
        `INSERT INTO gumroad_purchase_claims
          (sale_id,company_id,claimed_by,buyer_email,product_id,amount_minor,
           currency,subscription_id,status)
         VALUES ($1,$2,NULL,$3,$4,$5,$6,$7,'approved')
         ON CONFLICT (sale_id) DO UPDATE SET
           company_id=EXCLUDED.company_id,buyer_email=EXCLUDED.buyer_email,
           product_id=EXCLUDED.product_id,subscription_id=EXCLUDED.subscription_id,
           status='approved',updated_at=NOW()`,
        [sale.id, company.rows[0].id, state.email, sale.productId, sale.price,
          sale.currency.toUpperCase(), sale.subscriptionId]
      );

      const rawToken = createRawToken();
      const tokenRow = await client.query(
        `INSERT INTO gumroad_activation_tokens
          (company_id,subscription_id,email,token_hash,expires_at)
         VALUES ($1,$2,$3,$4,$5)
         RETURNING id,company_id,subscription_id,email,expires_at,created_at`,
        [company.rows[0].id, subscription.rows[0].id, state.email,
          hashToken(rawToken), new Date(Date.now() + 72 * 60 * 60 * 1000)]
      );

      activation = {
        ...tokenRow.rows[0],
        company_name: company.rows[0].name,
        raw_token: rawToken,
      };
      shouldSendEmail = true;
      await client.query("COMMIT");
    }
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }

  const activationUrl = `${APP_URL}/activate-account?token=${encodeURIComponent(activation.raw_token || "")}`;
  if (shouldSendEmail && activation.raw_token) {
    try {
      await sendGumroadActivationEmail({
        recipientEmail: activation.email, activationUrl, expiresInHours: 72,
      });
    } catch (emailError) {
      console.error("SiteVoxa activation email failed:", emailError.message);
    }
  }

  return {
    activationUrl,
    email: activation.email,
    expiresAt: activation.expires_at,
    created: shouldSendEmail,
  };
}

async function resolveActivation(token, db) {
  if (!token || String(token).length < 32) throw new Error("INVALID_ACTIVATION_TOKEN");
  const { rows } = await db.query(
    `SELECT t.id,t.email,t.expires_at,t.used_at,
            c.id AS company_id,c.name AS company_name,c.email AS company_email
       FROM gumroad_activation_tokens t
       JOIN companies c ON c.id=t.company_id
      WHERE t.token_hash=$1 LIMIT 1`,
    [hashToken(String(token))]
  );
  const row = rows[0];
  if (!row) throw new Error("ACTIVATION_TOKEN_NOT_FOUND");
  if (row.used_at) throw new Error("ACTIVATION_TOKEN_USED");
  if (new Date(row.expires_at) <= new Date()) throw new Error("ACTIVATION_TOKEN_EXPIRED");
  return row;
}

export async function getGumroadActivation(token, db = pool) {
  return resolveActivation(token, db);
}

export async function consumeGumroadActivation({
  token, firstName, lastName, phone, password, companyName,
  companyEmail, companyPhone, db = pool,
} = {}) {
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const tokenHash = hashToken(String(token || ""));
    const locked = await client.query(
      `SELECT t.*,c.id AS locked_company_id
         FROM gumroad_activation_tokens t
         JOIN companies c ON c.id=t.company_id
        WHERE t.token_hash=$1 FOR UPDATE OF t`,
      [tokenHash]
    );
    const row = locked.rows[0];
    if (!row) throw new Error("ACTIVATION_TOKEN_NOT_FOUND");
    if (row.used_at) throw new Error("ACTIVATION_TOKEN_USED");
    if (new Date(row.expires_at) <= new Date()) throw new Error("ACTIVATION_TOKEN_EXPIRED");

    const existingUser = await client.query(
      "SELECT id FROM users WHERE LOWER(email)=LOWER($1) LIMIT 1", [row.email]
    );
    if (existingUser.rows.length) throw new Error("ACTIVATION_EMAIL_ALREADY_REGISTERED");

    const bcrypt = await import("bcryptjs");
    const passwordHash = await bcrypt.default.hash(String(password), 12);

    const ownerRole = await client.query(
      `SELECT id,name,description FROM roles WHERE LOWER(name)='owner' LIMIT 1`
    );
    if (!ownerRole.rows[0]) throw new Error("OWNER_ROLE_NOT_CONFIGURED");

    const user = await client.query(
      `INSERT INTO users(first_name,last_name,email,phone,password_hash)
       VALUES($1,$2,$3,$4,$5)
       RETURNING id,first_name,last_name,email,phone,avatar_url,is_active,created_at`,
      [firstName.trim(),lastName.trim(),row.email.toLowerCase(),phone?.trim() || null,passwordHash]
    );

    const company = await client.query(
      `UPDATE companies
          SET name=$2,email=COALESCE($3,email),phone=COALESCE($4,phone),updated_at=NOW()
        WHERE id=$1
        RETURNING id,name,email,phone,address,created_at`,
      [row.company_id,String(companyName || "").trim() || "SiteVoxa Workspace",
       companyEmail?.trim() || row.email,companyPhone?.trim() || null]
    );

    await client.query(
      `INSERT INTO company_members(company_id,user_id,role_id) VALUES($1,$2,$3)`,
      [row.company_id,user.rows[0].id,ownerRole.rows[0].id]
    );

    await client.query(
      `UPDATE gumroad_purchase_claims SET claimed_by=$2,updated_at=NOW()
        WHERE company_id=$1 AND subscription_id=(
          SELECT subscription_id FROM gumroad_activation_tokens WHERE id=$3
        )`,
      [row.company_id,user.rows[0].id,row.id]
    );

    await client.query("UPDATE gumroad_activation_tokens SET used_at=NOW() WHERE id=$1",[row.id]);
    await client.query("COMMIT");

    return { user:user.rows[0],company:company.rows[0],role:ownerRole.rows[0] };
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}
