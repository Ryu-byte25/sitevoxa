// Authoritative SiteVoxa subscription catalogue.
// The frontend may display prices, but checkout must always resolve amounts here.

export const SITEVOXA_PLANS = Object.freeze({
  starter: Object.freeze({
    id: "starter",
    name: "Starter",
    prices: Object.freeze({
      nigeria: Object.freeze({
        currency: "NGN",
        monthly: 40000,
        annual: 400000,
      }),
      international: Object.freeze({
        currency: "USD",
        monthly: 399.99,
        annual: 3999,
      }),
    }),
  }),

  professional: Object.freeze({
    id: "professional",
    name: "Professional",
    prices: Object.freeze({
      nigeria: Object.freeze({
        currency: "NGN",
        monthly: 80000,
        annual: 800000,
      }),
      international: Object.freeze({
        currency: "USD",
        monthly: 799.99,
        annual: 7999,
      }),
    }),
  }),

  business: Object.freeze({
    id: "business",
    name: "Business",
    prices: Object.freeze({
      nigeria: Object.freeze({
        currency: "NGN",
        monthly: 150000,
        annual: 1500000,
      }),
      international: Object.freeze({
        currency: "USD",
        monthly: 1499.99,
        annual: 14999,
      }),
    }),
  }),
});

export const VALID_MARKETS = Object.freeze(["nigeria", "international"]);
export const VALID_BILLING_CYCLES = Object.freeze(["monthly", "annual"]);

export function resolvePlanPrice({ planId, market, billingCycle }) {
  const normalizedPlanId = String(planId || "").trim().toLowerCase();
  const normalizedMarket = String(market || "").trim().toLowerCase();
  const normalizedBillingCycle = String(billingCycle || "").trim().toLowerCase();

  const plan = SITEVOXA_PLANS[normalizedPlanId];
  if (!plan) {
    throw new Error("INVALID_PLAN");
  }

  if (!VALID_MARKETS.includes(normalizedMarket)) {
    throw new Error("INVALID_MARKET");
  }

  if (!VALID_BILLING_CYCLES.includes(normalizedBillingCycle)) {
    throw new Error("INVALID_BILLING_CYCLE");
  }

  const marketPrice = plan.prices[normalizedMarket];
  const amount = marketPrice[normalizedBillingCycle];

  return Object.freeze({
    planId: plan.id,
    planName: plan.name,
    market: normalizedMarket,
    billingCycle: normalizedBillingCycle,
    currency: marketPrice.currency,
    amount,
  });
}
