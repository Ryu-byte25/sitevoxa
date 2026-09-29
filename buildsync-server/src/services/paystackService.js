import crypto from "crypto";

const PAYSTACK_BASE_URL = "https://api.paystack.co";

function getSecretKey() {
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key) throw new Error("PAYSTACK_SECRET_KEY is not configured.");
  return key;
}

async function paystackRequest(path, options = {}) {
  const response = await fetch(`${PAYSTACK_BASE_URL}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${getSecretKey()}`,
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok || !payload?.status) {
    const error = new Error(payload?.message || `Paystack request failed (${response.status}).`);
    error.status = response.status;
    error.payload = payload;
    throw error;
  }

  return payload.data;
}

export function toMinorUnit(amount) {
  const numeric = Number(amount);
  if (!Number.isFinite(numeric) || numeric <= 0) {
    throw new Error("INVALID_PAYMENT_AMOUNT");
  }
  return Math.round(numeric * 100);
}

export function createPaymentReference() {
  return `SVX-${Date.now()}-${crypto.randomBytes(6).toString("hex")}`;
}

export async function initializePaystackTransaction({
  email,
  amountMinor,
  currency,
  reference,
  callbackUrl,
  metadata,
}) {
  return paystackRequest("/transaction/initialize", {
    method: "POST",
    body: JSON.stringify({
      email,
      amount: String(amountMinor),
      currency,
      reference,
      ...(callbackUrl ? { callback_url: callbackUrl } : {}),
      metadata: JSON.stringify(metadata || {}),
    }),
  });
}

export async function verifyPaystackTransaction(reference) {
  return paystackRequest(`/transaction/verify/${encodeURIComponent(reference)}`, {
    method: "GET",
  });
}

export function verifyPaystackWebhookSignature(rawBody, signature) {
  if (!rawBody || !signature) return false;

  const expected = crypto
    .createHmac("sha512", getSecretKey())
    .update(rawBody)
    .digest("hex");

  const received = String(signature);
  if (expected.length !== received.length) return false;

  return crypto.timingSafeEqual(
    Buffer.from(expected, "utf8"),
    Buffer.from(received, "utf8")
  );
}
