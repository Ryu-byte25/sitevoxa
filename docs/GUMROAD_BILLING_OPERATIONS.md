# Gumroad billing operations

## Implemented

Only an approved purchase claim links a Gumroad membership to a company. First activation remains operator approved with `node scripts/approveGumroadClaim.js <sale_id>`; it now verifies the subscriber and its charges and uses the purchased interval. There is no automatic owner creation or email-based takeover.

After approval, renewals are automatic. The webhook accepts either `sale_id` (sale/refund/dispute) or `subscription_id` (membership lifecycle). It treats all fields as notifications, retrieves authenticated subscriber state and every purchase ID, verifies product, buyer, amount, currency and interval, and commits the payment ledger, observations and company subscription in one transaction. A database advisory lock serializes verification and updates across replicas. Replaying a delivery recalculates the same paid boundary; it never adds a term to the current date.

Gumroad IDs may be base64 strings ending in `==`. Sales API uses `subscription_duration` and `chargedback`; Licenses API uses different field names. Both supported interval names and six-month aliases are normalized. Dispute-won clears the dispute block, but never a refund or outstanding chargeback.

Paid coverage is the latest non-reversed successful charge plus its purchased interval, with calendar month-end clamping. Provider cancellation/failure/end dates can shorten that coverage. Cancelled membership retains access until that boundary. A failed renewal persists as `past_due`, retaining only existing paid coverage; successful recovery clears failure. Refunded/disputed/chargebacked charges cannot grant coverage. Missing or malformed dates fail closed. Discounts, unsupported intervals, or purchase limits require operator review rather than guessed access.

Companies without a commercial subscription retain the existing demo experience. Companies with expired, invalid or revoked commercial subscriptions cannot fall back to demo: authenticated company API operations return 402, while authentication, billing and company switching remain available for recovery. Socket connections and incoming packets enforce the same policy; connected sockets are also rechecked every 30 seconds.

## Deployment

API startup applies only migrations 090 and 091 transactionally, under an advisory migration lock, before accepting connections. Missing foundation tables or conflicting pre-existing Gumroad assignments stop startup safely. `node scripts/migrateGumroadBilling.js` applies the same isolated migrations manually. Do not run all historical migrations just to add billing.

Required server variables: `GUMROAD_ACCESS_TOKEN` (view_sales scope), `GUMROAD_ENTERPRISE_PRODUCT_ID`, and the existing PostgreSQL DB_* and JWT configuration. Do not put tokens in public URLs or frontend variables.

Register Gumroad resource subscriptions pointing to `/api/payments/gumroad/webhook` for sale, refund, dispute, dispute_won, cancellation, subscription_updated, subscription_ended and subscription_restarted. The existing notifications remain compatible. Do not trust the resource label or incoming email/amount as authorization.

The API reconciles all linked memberships on startup and every 15 minutes when credentials are configured. A busy run cannot overlap itself. Multiple replicas serialize each membership with PostgreSQL locks. For sleeping/free services, also schedule `node scripts/reconcileGumroadSubscriptions.js` externally; the endpoint access checks always deny expired coverage even when no scheduler is running. The script exits nonzero if any membership cannot be verified. `provider_verified_at` and `provider_last_error` expose persistent reconciliation health for operators. API health continues to check database connectivity.

## Validation and limits

`npm test` runs HTTP-to-PostgreSQL integration tests against an embedded PostgreSQL engine with authenticated Gumroad API fixtures. GitHub Actions runs the same suite against PostgreSQL 17, including concurrent webhook requests. Only a database named `sitevoxa_billing_test` may be reset by the integration suite. It never uses production DB_* settings.

Fixtures verify provider contract handling, not actual seller-account permissions or webhook registration. Before accepting payments, verify the deployed commit, healthy startup, configuration, registered Gumroad resources, one seller test purchase/renewal/lifecycle sequence, and the resulting company access. No live charge, refund, or seller-account modification is performed by these tests.

Provider contract references: https://gumroad.com/api ; https://gumroad.com/help/article/76-license-keys ; Gumroad's own implementation at https://github.com/antiwork/gumroad/blob/main/app/models/subscription.rb and https://github.com/antiwork/gumroad/blob/main/app/models/purchase.rb .
