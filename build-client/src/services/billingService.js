import api from "@/services/api";

export async function getSubscription() {
  const { data } = await api.get("/payments/subscription");
  return data?.subscription || null;
}

export async function getPaymentHistory() {
  const { data } = await api.get("/payments/history");
  return data?.payments || [];
}

export async function verifyPayment(reference) {
  const { data } = await api.get(`/payments/verify/${encodeURIComponent(reference)}`);
  return data;
}


export async function initializePublicCheckout(payload) {
  const { data } = await api.post("/payments/public/checkout", payload);
  return data?.checkout;
}

export async function verifyPublicPayment(reference) {
  const { data } = await api.get(`/payments/public/verify/${encodeURIComponent(reference)}`);
  return data;
}
