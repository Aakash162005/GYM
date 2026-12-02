# Registration Workflow

## Purpose

Define visitor registration, staff review, membership creation, and rejection behavior.

## Scope

Online registration requests for a single gym. Walk-in enrollment can use an admin-created member/request flow later; it must still create auditable records and follow membership rules.

## Functional requirements

- Public account signup collects only full name, mobile number, and password; it does not submit a membership request.
- After signing in, a member submits a separate membership application with an available plan, today/future joining date, and online/pay-at-gym method.
- Every request enters `pending`; payment does not approve it.
- Only staff/admin can approve or reject a pending request.
- Approval creates exactly one membership using the selected date and a stored plan snapshot.
- A future membership remains `upcoming`; it cannot be `active` before its start date.
- Rejected requests and associated payments remain in history.

## State model

| Entity | States | Transition authority |
|---|---|---|
| Registration | `pending` → `approved` or `rejected` | Staff/admin only |
| Membership | `upcoming` → `active` → `expired`; explicit `cancelled` | Date reconciliation or authorized cancellation |
| Payment | `pending`, `partial`, `paid`, `overdue`, `refunded` | Derived from successful collection/refund ledger entries and due date |

Payment and membership transitions are independent. `approved` does not mean `paid`; `paid` does not mean `approved` or `active`.

## Workflow

```mermaid
stateDiagram-v2
  [*] --> pending
  pending --> rejected: staff rejects
  pending --> approved: staff approves
  approved --> upcoming: joining date is future
  approved --> active: joining date is today/past and end date not passed
  upcoming --> active: gym-local date reaches start
  active --> expired: gym-local date is after inclusive end
```

1. Public signup creates only a member account/profile from full name, mobile number, and password. It does not collect email or WhatsApp consent.
2. The member may separately opt in to WhatsApp in member settings.
3. After sign-in, the member selects a published plan, joining date, and payment preference to submit a membership request; the API validates the plan and gym-local date, stores the plan snapshot, and records any separate consent.
4. Online method allows order creation; pay-at-gym begins without a provider order.
5. Staff reviews the request and current payment state.
6. On approval, a transaction sets decision and creates one membership with `startsOn=joiningDate` and `endsOn=startsOn + durationDays - 1` calendar days.
7. On rejection, record actor, time, and reason. If a payment is captured, initiate/document refund; never delete it.
8. Optional notifications are queued only after commit and only if consent is active.

## Examples

For `joiningDate=2026-12-10`, a 30-day plan has inclusive end date `2027-01-08`. If approved on `2026-12-05`, membership is `upcoming`; if approved on `2026-12-12`, it is eligible to be `active` because the selected start date has passed. Whether late approval should shift the date is not specified; this design preserves the selected date and requires owner confirmation.

## Technical requirements

Use an atomic approval operation, unique `memberships.registrationId`, server-local date conversion, immutable decision details, and idempotent notification enqueue. Reject stale or duplicate decisions with `409 CONFLICT`. The complete schema and indexes are defined in [05-DATABASE-DESIGN.md](05-DATABASE-DESIGN.md).

## Dependencies

Registration uses the canonical fields in [Database Design](DATABASE-DESIGN.md), endpoints in [API Documentation](API-DOCUMENTATION.md), and payment handling in [Payment Integration](PAYMENT-INTEGRATION.md).

## Implementation considerations

Phone-number verification is not currently implemented; require E.164 formatting and unique account phone numbers, but do not imply that ownership is verified. Account creation and membership application are separate actions. Cancellation rules and treatment of payment captured after rejection remain owner decisions. A webhook can race with approval/rejection; state updates must be independent and transaction-safe.

## Acceptance criteria

- No registration directly creates an active membership.
- Account signup accepts only full name, mobile number, and password, and creates no membership request.
- Membership application happens after sign-in and collects its plan, joining date, and payment preference separately.
- Only staff approval creates a membership, once.
- Joining date and duration snapshot determine membership dates.
- Payment updates never change registration approval or membership status.
- Rejection and refund states are retained and auditable.
