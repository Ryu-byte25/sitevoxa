import crypto from "node:crypto";
import pool from "../config/database.js";
import { sendPaystackActivationEmail } from "./emailService.js";

const APP_URL = String(process.env.SITEVOXA_APP_URL || "https://app.sitevoxa.com").replace(/\/$/, "");

const hashToken = token => crypto.createHash("sha256").update(String(token)).digest("hex");
const createRawToken = () => crypto.randomBytes(32).toString("base64url");

function periodEnd(start, cycle) {
  const end = new Date(start);
  if (cycle === "annual") end.setUTCFullYear(end.getUTCFullYear() + 1);
  else end.setUTCMonth(end.getUTCMonth() + 1);
  return end;
}

export async function ensurePaystackActivation({ transaction, providerData, db = pool }) {
  if (!transaction?.id || transaction.provider !== "paystack") throw new Error("PAYSTACK_TRANSACTION_REQUIRED");
  if (transaction.status !== "successful") throw new Error("PAYSTACK_PAYMENT_NOT_SUCCESSFUL");

  const client = await db.connect();
  let activation;
  let shouldSendEmail = false;
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))", [
      `paystack:activation:${transaction.provider_reference}`,
    ]);

    const existing = await client.query(
      `SELECT t.*, c.name AS company_name
         FROM paystack_activation_tokens t
         JOIN companies c ON c.id=t.company_id
        WHERE t.payment_transaction_id=$1 LIMIT 1`,
      [transaction.id]
    );
    if (existing.rows[0]) {
      const existingRow = existing.rows[0];
      if (existingRow.used_at) {
        activation = existingRow;
        await client.query("COMMIT");
      } else {
        const rawToken = createRawToken();
        const refreshed = await client.query(
          `UPDATE paystack_activation_tokens
              SET token_hash=$2,expires_at=$3
            WHERE id=$1
          RETURNING id,company_id,subscription_id,payment_transaction_id,email,expires_at,created_at`,
          [existingRow.id, hashToken(rawToken), new Date(Date.now() + 72*60*60*1000)]
        );
        activation = { ...refreshed.rows[0], company_name: existingRow.company_name, raw_token: rawToken };
        shouldSendEmail = true;
        await client.query("COMMIT");
      }
    } else {
      const start = providerData?.paid_at ? new Date(providerData.paid_at) : new Date();
      const end = periodEnd(start, transaction.billing_cycle);
      const customerCode = providerData?.customer?.customer_code || null;
      const subscription = await client.query(
        `INSERT INTO subscriptions
          (company_id,plan_id,market,billing_cycle,currency,status,provider,
           provider_customer_code,current_period_start,current_period_end,
           cancel_at_period_end,provider_status,provider_verified_at)
         VALUES ($1,$2,$3,$4,$5,'active','paystack',$6,$7,$8,FALSE,$9,NOW())
         ON CONFLICT (company_id) DO UPDATE SET
           plan_id=EXCLUDED.plan_id,market=EXCLUDED.market,billing_cycle=EXCLUDED.billing_cycle,
           currency=EXCLUDED.currency,status='active',provider='paystack',
           provider_customer_code=EXCLUDED.provider_customer_code,
           current_period_start=EXCLUDED.current_period_start,current_period_end=EXCLUDED.current_period_end,
           cancel_at_period_end=FALSE,cancelled_at=NULL,payment_failed_at=NULL,
           provider_status=EXCLUDED.provider_status,provider_verified_at=NOW(),updated_at=NOW()
         RETURNING id`,
        [transaction.company_id, transaction.plan_id, transaction.market, transaction.billing_cycle,
          transaction.currency, customerCode, start, end, providerData?.status || "success"]
      );
      const subscriptionId = subscription.rows[0].id;
      await client.query(
        `UPDATE payment_transactions
            SET subscription_id=$2,status='successful',provider_transaction_id=$3,
                paid_at=COALESCE($4,NOW()),provider_payload=$5::jsonb,updated_at=NOW()
          WHERE id=$1`,
        [transaction.id, subscriptionId, providerData?.id ? String(providerData.id) : null,
          providerData?.paid_at || null, JSON.stringify(providerData || {})]
      );

      const rawToken = createRawToken();
      const tokenRow = await client.query(
        `INSERT INTO paystack_activation_tokens
          (company_id,subscription_id,payment_transaction_id,email,token_hash,expires_at)
         VALUES ($1,$2,$3,$4,$5,$6)
         RETURNING id,company_id,subscription_id,payment_transaction_id,email,expires_at,created_at`,
        [transaction.company_id, subscriptionId, transaction.id, transaction.customer_email,
          hashToken(rawToken), new Date(Date.now() + 72*60*60*1000)]
      );
      activation = { ...tokenRow.rows[0], company_name: (await client.query("SELECT name FROM companies WHERE id=$1",[transaction.company_id])).rows[0]?.name, raw_token: rawToken };
      shouldSendEmail = true;
      await client.query("COMMIT");
    }
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally { client.release(); }

  const activationUrl = activation.raw_token
    ? `${APP_URL}/activate-account?provider=paystack&token=${encodeURIComponent(activation.raw_token)}`
    : null;
  if (shouldSendEmail && activationUrl) {
    try {
      await sendPaystackActivationEmail({ recipientEmail: activation.email, activationUrl, expiresInHours: 72 });
    } catch (error) { console.error("SiteVoxa Paystack activation email failed:", error.message); }
  }
  return { activationUrl, email: activation.email, expiresAt: activation.expires_at, created: shouldSendEmail };
}

export async function getPaystackActivation(token, db = pool) {
  if (!token || String(token).length < 32) throw new Error("INVALID_ACTIVATION_TOKEN");
  const { rows } = await db.query(
    `SELECT t.id,t.email,t.expires_at,t.used_at,c.id AS company_id,c.name AS company_name,c.email AS company_email
       FROM paystack_activation_tokens t JOIN companies c ON c.id=t.company_id
      WHERE t.token_hash=$1 LIMIT 1`,
    [hashToken(token)]
  );
  const row = rows[0];
  if (!row) throw new Error("ACTIVATION_TOKEN_NOT_FOUND");
  if (row.used_at) throw new Error("ACTIVATION_TOKEN_USED");
  if (new Date(row.expires_at) <= new Date()) throw new Error("ACTIVATION_TOKEN_EXPIRED");
  return row;
}

export async function consumePaystackActivation({ token, firstName, lastName, phone, password, companyName, companyEmail, companyPhone, db = pool } = {}) {
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const locked = await client.query(
      `SELECT t.*,c.id AS locked_company_id
         FROM paystack_activation_tokens t JOIN companies c ON c.id=t.company_id
        WHERE t.token_hash=$1 FOR UPDATE OF t`,
      [hashToken(token || "")]
    );
    const row = locked.rows[0];
    if (!row) throw new Error("ACTIVATION_TOKEN_NOT_FOUND");
    if (row.used_at) throw new Error("ACTIVATION_TOKEN_USED");
    if (new Date(row.expires_at) <= new Date()) throw new Error("ACTIVATION_TOKEN_EXPIRED");

    const existing = await client.query("SELECT id FROM users WHERE LOWER(email)=LOWER($1) LIMIT 1",[row.email]);
    if (existing.rows.length) throw new Error("ACTIVATION_EMAIL_ALREADY_REGISTERED");

    const bcrypt = await import("bcryptjs");
    const passwordHash = await bcrypt.default.hash(String(password),12);
    const role = await client.query(`SELECT id,name,description FROM roles WHERE LOWER(name)='owner' LIMIT 1`);
    if (!role.rows[0]) throw new Error("OWNER_ROLE_NOT_CONFIGURED");

    const user = await client.query(
      `INSERT INTO users(first_name,last_name,email,phone,password_hash)
       VALUES($1,$2,$3,$4,$5)
       RETURNING id,first_name,last_name,email,phone,avatar_url,is_active,created_at`,
      [String(firstName).trim(),String(lastName).trim(),row.email.toLowerCase(),phone?.trim()||null,passwordHash]
    );
    const company = await client.query(
      `UPDATE companies SET name=$2,email=COALESCE($3,email),phone=COALESCE($4,phone),updated_at=NOW()
        WHERE id=$1 RETURNING id,name,email,phone,address,created_at`,
      [row.company_id,String(companyName||"").trim()||"SiteVoxa Workspace",companyEmail?.trim()||row.email,companyPhone?.trim()||null]
    );
    await client.query("INSERT INTO company_members(company_id,user_id,role_id) VALUES($1,$2,$3)",[row.company_id,user.rows[0].id,role.rows[0].id]);
    await client.query("UPDATE paystack_activation_tokens SET used_at=NOW() WHERE id=$1",[row.id]);
    await client.query("COMMIT");
    return { user:user.rows[0],company:company.rows[0],role:role.rows[0] };
  } catch(error) {
    await client.query("ROLLBACK").catch(()=>{});
    throw error;
  } finally { client.release(); }
}
