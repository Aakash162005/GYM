# Database Design

## Purpose

Provide a concise entry point to SmartGym's canonical MongoDB model. The complete, implementation-level field specification and sample documents are in [05-DATABASE-DESIGN.md](05-DATABASE-DESIGN.md).

## Scope

One physical gym using MongoDB and Mongoose. This summary covers collection ownership and lifecycle invariants; do not define additional incompatible fields or enum values here.

## Functional requirements

- Every registration is independently approved or rejected before it grants a membership.
- A membership is a dated historical term; renewal creates another membership, linked to the preceding term.
- Payment obligations and payment ledger entries are separate from membership/registration approval.
- Preserve registrations, memberships, payments, consent history, notifications, and audit history.
- Send WhatsApp messages only when the member has active recorded consent.

## Technical requirements

The canonical collections and Mongoose models are:

| Collection | Model | Responsibility |
|---|---|---|
| `admins` | `Admin` | Staff/admin operational profile |
| `members` | `Member` | Member details and WhatsApp consent |
| `useraccounts` | `UserAccount` | Login identity, credential hash, role, account state |
| `membershipplans` | `MembershipPlan` | Published/archived offerings |
| `memberships` | `Membership` | Approved membership periods and renewal chain |
| `registrations` | `Registration` | Applicant request and staff decision |
| `payments` | `Payment` | Payment obligation and collection/refund ledger |
| `notifications` | `Notification` | Consent-aware message queue and delivery record |
| `auditlogs` | `AuditLog` | Append-only business/security audit events |

Use MongoDB `ObjectId` references and explicit physical collection names. Store INR money as integer paise (`pricePaise`, `amountDuePaise`, `amountPaise`); use date-only `YYYY-MM-DD` strings for gym-local business dates and UTC `Date` for timestamps.

### Canonical state enums

| Record | Allowed status values |
|---|---|
| Registration | `pending`, `approved`, `rejected` |
| Membership | `upcoming`, `active`, `expired`, `cancelled` |
| Payment | `pending`, `partial`, `paid`, `overdue`, `refunded` |

These are independent state machines. Membership status is calculated from its start/end dates in the configured gym timezone unless explicitly cancelled. Payment status is calculated from successful collection/refund ledger entries, amount due, and an owner-configured due date. Failed collection attempts and pending refund attempts are transaction-entry states, not Payment status values.

## Workflow and example

Approval uses a MongoDB transaction: conditionally transition a pending registration, create exactly one membership from its saved plan snapshot, update the registration's membership reference, insert audit evidence, and enqueue any notification. A 30-day membership starting `2026-12-10` ends `2027-01-08` inclusive; it is `upcoming` before the start date.

## Dependencies

Read [05-DATABASE-DESIGN.md](05-DATABASE-DESIGN.md) as the field-level contract. Registration, API, payment, authentication, and WhatsApp workflows are linked in that specification.

## Implementation considerations

Use unique indexes and idempotency keys to handle concurrent duplicate submissions and approval. Run transactions on a replica set, deploy indexes as reviewed migrations, and never rely on Mongoose `unique` as a validator. Owner confirmation is required for timezone, overdue policy, retention, shared-phone behavior, and cancellation/refund policy.

## Acceptance criteria

- All application models match the schemas and status enums in [05-DATABASE-DESIGN.md](05-DATABASE-DESIGN.md).
- No implementation stores money as a floating-point amount.
- Payment and membership updates remain independent.
- Historical documents are not overwritten or hard-deleted as part of renewal or correction.
