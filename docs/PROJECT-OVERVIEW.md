# Project Overview

## Purpose

Define the product boundary and shared vocabulary for SmartGym so product, design, and engineering work from one consistent description.

## Scope

SmartGym manages operations for **one physical gym**. It consists of a public website, authenticated member portal, and authenticated staff dashboard, backed by a REST API and MongoDB. It is not a gym marketplace, franchise platform, access-control system, or accounting replacement.

## Product summary

Visitors browse active membership plans and submit a registration request with contact details, a joining date, and a payment preference. Every request is reviewed by gym staff. Members can review their own membership and payment history. Authorized staff manage plans, approve or reject requests, maintain member records, record in-person payments, and access operational reports. Payment processing is through Razorpay; optional outbound WhatsApp notifications use the official Meta WhatsApp Cloud API and require consent.

### User groups

| User | Primary needs | Access boundary |
|---|---|---|
| Visitor | View public information/plans and submit a request | Public resources and their own registration flow |
| Member | Review their account, membership, and transactions | Own records only |
| Staff | Process registrations, members, and payments | Operational records needed for assigned duties |
| Admin | Configure plans/settings and manage staff access | Full gym administration |

## Functional requirements

1. Publish gym information and currently available plans.
2. Accept online and pay-at-gym registration requests.
3. Require staff approval before creating a membership.
4. Allow the applicant to choose today or a future joining date.
5. Keep payment state distinct from membership state.
6. Preserve historical memberships and payment records.
7. Let staff approve/reject requests and document decisions.
8. Let a member view only their own membership and payment history.
9. Send WhatsApp messages only when the relevant consent is active.
10. Provide staff search, filters, summaries, and auditable actions.

## Technical requirements

- React + Vite frontend, Express/Node.js REST API, MongoDB/Mongoose persistence.
- JWT-based authentication, password hashing with bcrypt, explicit role and ownership checks.
- Razorpay server-created orders and server-verified payment results.
- Meta WhatsApp Cloud API through a backend integration adapter.
- Deploy frontend on Vercel, API on Render, database on MongoDB Atlas.
- Use the canonical API and database contracts in [06-API-DOCUMENTATION.md](06-API-DOCUMENTATION.md) and [05-DATABASE-DESIGN.md](05-DATABASE-DESIGN.md).
- Use INR integer paise for money and gym-local `YYYY-MM-DD` dates for membership periods.

### Shared lifecycle vocabulary

| Entity | Canonical states |
|---|---|
| Registration | `pending`, `approved`, `rejected` |
| Membership | `upcoming`, `active`, `expired`, `cancelled` |
| Payment | `pending`, `partial`, `paid`, `overdue`, `refunded` |

These are separate state machines: a captured payment does not approve a registration or activate a membership.

## Core workflows

```mermaid
flowchart LR
  V[Visitor] --> P[Browse plans]
  P --> R[Submit registration]
  R --> A{Staff decision}
  A -->|Reject| X[Rejected request]
  A -->|Approve| M[Create upcoming or active membership]
  R --> Pay[Online payment or pay at gym]
  Pay --> PS[Payment state tracked separately]
  M --> Portal[Member portal]
  PS --> Portal
  M --> WA[Consent-checked WhatsApp notification]
```

## Examples

- Request submitted for a plan with `joiningDate=2026-12-10` and online payment preference is `pending`; it is not a membership.
- After approval, a membership may be `upcoming` until the gym-local joining date. Payment can independently be `paid` or `pending`.
- A rejected request with a captured payment remains rejected and retains its payment record; staff follow the documented refund process.

## Dependencies

Registration depends on an active member account, published plan, and API validation. Membership creation depends on staff approval and the immutable plan snapshot. Payments depend on the Payment obligation/ledger, Razorpay or staff collection, and idempotent event processing. Notifications depend on member consent and approved templates. Dashboard and portal views depend on role/ownership authorization and the shared data model.

## Implementation considerations

Treat dates as calendar dates in the configured gym timezone, not arbitrary browser timestamps. Use explicit lifecycle states, immutable references, audit events for consequential changes, and server-side authorization. Document and confirm assumptions from the root [README](../README.md) before launch.

## Acceptance criteria

- Product scope is explicitly single-gym.
- All three interfaces and their user boundaries are described.
- Approval, selected joining date, payment/membership separation, history retention, and WhatsApp consent are represented consistently.
- All downstream docs use the same terminology and contracts.
