# SiteVoxa Gumroad Enterprise launch gate

Status: **NOT READY TO ACCEPT PAID ORDERS**. Keep the Gumroad listing unpublished until every gate below is passed.

## Current implementation
- `POST /api/auth/register` creates a company, owner membership, and password-based user without checking payment.
- `POST /api/auth/login` authenticates an owner.
- Company switching and invitation routes exist.
- `subscriptions`, `payment_transactions`, and `payment_webhook_events` are provisioned by migration 022.
- Existing checkout/webhook controller is for **Paystack**, not Gumroad. Do not interpret Paystack subscription activation as Gumroad integration.
- `requirePlan` exists, but must be audited for consistent enforcement on all paid endpoints.
- Gumroad membership listing is intended at USD 5,000/year, one company, unlimited projects/users, with storage and support terms to be agreed.

## Mandatory security gates
1. Verify Gumroad seller payout eligibility and that the product type and billing schedule are supported.
2. Obtain Gumroad's **documented** transaction verification method, authenticated API credentials, and any webhook authentication mechanism. Do not trust an unauthenticated Gumroad Ping payload or customer-supplied receipt screenshot.
3. Associate each **verified** purchase with exactly one company. Persist provider, immutable transaction/subscription identifiers, amount, currency, product/tier, customer identity, and billing period. Reject mismatched product, amount, currency, and duplicate assignments.
4. Make payment processing transactional and idempotent. Concurrent deliveries must never extend a term twice.
5. For first activation, issue an expiring, single-use owner setup invitation. Never email passwords. For existing users, link only after proof of ownership.
6. Enforce paid entitlement server-side for every billable operation, including WebSocket access and background jobs. Decide trial/demo behavior explicitly; avoid disabling legitimate existing accounts without a migration plan.
7. Handle renewal, cancellation at period end, refund, dispute/chargeback, failed payment, and expiry. Verify provider state before revoking/continuing access.
8. Publish actual terms: storage and fair use, availability, support hours, refund policy, taxes, cancellation, data export and deletion.
9. Ensure the receipt's support contact is monitored and onboarding content contains a verified link.

## Acceptance test matrix (staging, not production payments)
- New paid buyer: verified purchase -> one company owner -> one active annual entitlement -> owner sets password -> login.
- Duplicate webhook and concurrent webhook: one transaction, no duplicate workspace or term extension.
- Forged webhook/receipt and wrong product/amount/currency: no activation.
- Existing buyer's email mismatch: no account takeover.
- Renewal: term extends exactly once from correct boundary.
- Cancel: access persists only through paid-through date; no further renewal.
- Refund/chargeback: access policy applied and logged.
- Expired or unpaid user: paid APIs and sockets reject access.
- Different companies: data and entitlements remain isolated.
- Failure during provisioning: rollback or retry without partial activation.
- Test customer invitation expiry, password reset, email delivery, and logout.

## Manual fulfillment fallback
Until authenticated Gumroad verification is integrated, **do not automatically activate accounts**. A human operator must independently verify a purchase in the seller dashboard, confirm the buyer's identity, document the purchase reference and subscription term, and provision only through an audited admin workflow. Such an admin workflow is not yet implemented.

## Configuration still required
Gumroad account API credentials and product/permalink identifiers; verified provider webhook semantics; dedicated support address; approved terms; staging buyer account and test transaction data. Never commit credentials to Git.
