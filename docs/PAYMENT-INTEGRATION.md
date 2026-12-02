# Payment Integration

## Purpose

Specify safe online collection with Razorpay and auditable in-person payment recording.

## Scope

Razorpay order/checkout/webhook integration and staff-entered payment for pay-at-gym registrations. Partial collections are represented in the payment ledger. Taxes, discounts, chargebacks, and refund policy require owner decisions before implementation.

## Functional requirements

- Support online payment and pay-at-gym choice.
- Create orders only on the backend, using registration's stored amount and currency.
- Verify checkout signatures and webhook signatures server-side.
- Treat provider webhook as authoritative for final payment state, with reconciliation for delayed events.
- Keep payment status independent from registration approval and membership status.
- Preserve payment and refund history; never delete or silently overwrite transactions.

## Technical requirements

1. Browser requests `POST /api/v1/payments/razorpay/orders` for an eligible registration.
2. API verifies ownership, `paymentPreference=online`, and allowed state; calculates amount from the server-created Payment obligation based on the stored plan snapshot.
3. API creates Razorpay order and persists provider order ID before returning checkout parameters.
4. Client opens Razorpay Checkout; client callback is informational until server verification.
5. Razorpay webhook is verified using the exact raw request body and webhook secret; event processing is idempotent.
6. API appends a transaction for each verified capture/failure/refund and recalculates Payment status using the canonical ledger rules in [05-DATABASE-DESIGN.md](05-DATABASE-DESIGN.md).

## Workflow: payment lifecycle

```mermaid
sequenceDiagram
  participant Member
  participant API
  participant Razorpay
  participant DB
  Member->>API: Create order for registration
  API->>DB: Verify registration and save pending order
  API->>Razorpay: Create order (server amount)
  Razorpay-->>API: Order ID
  API-->>Member: Checkout data
  Member->>Razorpay: Complete checkout
  Razorpay->>API: Signed webhook
  API->>API: Verify signature + deduplicate event
  API->>DB: Update Payment only
```

## Examples

The API may return `{ "data": { "orderId": "order_x", "amountPaise": 250000, "currency": "INR", "keyId": "<public-key-id>" } }`. `keyId` is public checkout configuration, not the secret. Never trust an amount supplied by the browser.

For in-person collection, staff calls `POST /api/v1/admin/payments` with registration/member reference, amount, method, and receipt reference. The server validates amount and records actor/time. Manual recording does not imply membership approval.

## Failure, refund, and reconciliation

- Duplicate webhook: acknowledge safely and do not double-credit.
- Invalid signature: reject and alert; do not update payment.
- Temporary DB/provider failure: return/retry according to provider protocol and persist a reconciliation path.
- Registration rejected after payment: close the obligation to further collection and append a refund transaction; Payment status becomes `refunded` only after a verified full refund. A pending/failed refund is represented on its transaction, not as an extra Payment status.
- Refund policy, authority, deadlines, and partial-refund rules are owner decisions.

## Dependencies

Uses `payments`, `registrations`, and `memberships` in [Database Design](DATABASE-DESIGN.md) and endpoints in [API Documentation](API-DOCUMENTATION.md).

## Implementation considerations

Use test-mode credentials in development via secret storage; never place secrets in docs, logs, Vite variables, or commits. Store provider identifiers and normalized events, not card details. Configure webhook endpoints and events in Razorpay dashboard after deployment; do not claim production readiness until a live test and reconciliation path are exercised.

## Acceptance criteria

- Tampered signature and client-supplied amount cannot mark a payment paid.
- Replayed events produce no duplicate payment effect.
- Failed/late events and refund statuses are visible to staff.
- Membership state is unchanged by all payment callbacks.
