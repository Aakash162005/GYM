# Product Requirements

## Purpose

Specify the behavior that the first SmartGym release must deliver and provide verifiable acceptance criteria.

## Scope

This specification covers the public website, registration, member portal, staff operations, payments, and consent-based WhatsApp notifications for one gym. It excludes multi-tenancy, inventory, payroll, class scheduling, biometric access, and native mobile applications.

## Functional requirements

| ID | Requirement | Priority | Acceptance criterion |
|---|---|---:|---|
| FR-01 | Show gym information and published plans | Must | Public visitor can see plan name, price, duration, and status; unpublished plans cannot be selected |
| FR-02 | Keep account signup separate from membership application | Must | Signup accepts only full name, mobile number, and password and creates no membership request; an authenticated member separately submits plan, joining date, and payment preference to create a pending request |
| FR-03 | Require staff approval for every online request | Must | No request creates a membership before an authorized approval |
| FR-04 | Accept today or future joining dates | Must | Past dates are rejected at submission; server uses configured gym-local date |
| FR-05 | Support online and pay-at-gym payment methods | Must | `paymentPreference` is `online` or `offline`; offline collection is recorded by staff |
| FR-06 | Create membership dates from approved request and plan snapshot | Must | Start equals selected joining date; inclusive end follows `durationDays` rule |
| FR-07 | Prevent membership activation before start date | Must | Future-start membership is `upcoming`, not `active` |
| FR-08 | Keep payment and membership status independent | Must | Payment updates never set membership status; membership lifecycle does not imply paid |
| FR-09 | Preserve historical memberships and payment records | Must | Changes do not delete past records; payment corrections have an audit trail |
| FR-10 | Approve or reject a pending registration | Must | Only staff/admin can decide; decision actor, time, and reason are stored |
| FR-11 | Give members access to their own membership and payment history | Must | Cross-member ID requests are denied |
| FR-12 | Send WhatsApp only with recorded active consent | Must | Message dispatcher checks consent at send time and records provider result |
| FR-13 | Provide admin search, filters, dashboard summaries, and reports | Must | Staff can find requests/members/payments and view date-bounded aggregates |
| FR-14 | Allow admins to manage plans and staff accounts | Should | Admin-only actions are validated and audited |

## Non-functional requirements

- **Security:** HTTPS in production; hashed passwords; least-privilege authorization; webhook signature validation; secret management.
- **Reliability:** Payment webhooks and approval actions are idempotent; external provider failures are visible and retryable.
- **Privacy:** Member records are scoped to the authenticated user; WhatsApp consent is explicit and revocable.
- **Accessibility:** Keyboard-operable workflows, visible focus, semantic labels, and WCAG 2.1 AA-oriented contrast.
- **Maintainability:** Separate route/controller/service/model/integration layers; shared API error envelope.
- **Performance:** Paginate operational lists; use indexed filters; set and measure production SLOs before claiming targets.
- **Auditability:** Record who approved/rejected, who recorded in-person payment, and provider transaction identifiers.

## Technical requirements

Use the stack in [Technology Stack](TECHNOLOGY-STACK.md). The API owns validation, business rules, date calculations, authorization, payment verification, and notifications. The browser is not authoritative for price, payment status, membership status, or user identity. The canonical collection fields and allowed status enums are in [05-DATABASE-DESIGN.md](05-DATABASE-DESIGN.md); endpoint request/response shapes are in [06-API-DOCUMENTATION.md](06-API-DOCUMENTATION.md).

## Workflows

1. **Visitor:** create an account with name, mobile number, and password → sign in → choose plan, joining date, and payment preference → submit membership request → receive request reference.
2. **Staff:** review pending request and payment evidence → approve/reject → create membership only on approval.
3. **Member:** authenticate → inspect own profile, membership status, and transaction history.
4. **Payment:** server creates order → Razorpay checkout → verified webhook updates payment only → reconcile async outcomes.
5. **Messaging:** evaluate event and consent → send approved template → persist attempt and result.

## Examples

For a 30-day plan with a start date of `2026-12-10`, assumed inclusive end date is `2027-01-08`. At `2026-12-09` membership status is `upcoming`; payment status may independently be `paid`.

## Dependencies

FR-02–FR-07 depend on the plan and registration model. FR-08–FR-09 depend on separate Payment and Membership records. FR-11 depends on authentication/ownership enforcement. FR-12 depends on consent storage and WhatsApp integration.

## Implementation considerations

The owner must confirm timezone, plan duration semantics, due-date/grace policy, taxes, identity checks, payment/refund policy, and staff role needs. MVP stores INR amounts as integer paise; any currency change requires revisiting the database contract. Model decisions explicitly; do not encode them as frontend-only assumptions.

## Acceptance criteria

- Every Must requirement has an automated test or a documented manual test.
- Negative cases (unauthorized approval, past date, cross-member access, payment without signature, messaging without consent) are covered.
- No flow conflates request approval, payment completion, or membership activation.
