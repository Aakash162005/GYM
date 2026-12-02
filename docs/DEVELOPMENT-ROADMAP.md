# Development Roadmap

## Purpose

Sequence SmartGym implementation into testable delivery increments with explicit dependencies and release gates.

## Scope

Recommended MVP build plan for one gym. This is an execution sequence, not a commitment to dates or staffing.

## Functional requirements

Deliver the confirmed business requirements before optional enhancements. Keep each increment deployable and testable, preserve history, and make payment/membership state separation a release gate.

## Phases

| Phase | Deliverables | Exit criteria |
|---|---|---|
| 0. Confirm decisions | Timezone, currency/taxes, duration semantics, identity/consent/refund policies, brand content | Owner-approved decision record |
| 1. Foundation | Separate frontend/API, config validation, MongoDB connection, health, logging, CI | Local and staging builds; no secrets committed |
| 2. Identity | User model, bcrypt, JWT/refresh, role middleware, account provisioning | Auth and ownership tests pass |
| 3. Catalog and registration | Published plans, visitor/member account, request form, date/payment choices | Pending request only; date and validation tests pass |
| 4. Staff operations | Registration list/detail, approval/rejection, membership snapshots, audit | Idempotent decision flow and membership lifecycle tests pass |
| 5. Payments | Razorpay test orders/webhooks, manual collection, reconciliation/refund tracking | Tampered/replayed webhook and payment separation tests pass |
| 6. Member portal | Own memberships/payments/profile/consent | Cross-user access tests and accessible UI checks pass |
| 7. Notifications and reporting | Meta templates/consent gate, message log, dashboard summaries | Opt-out suppression and delivery failure handling verified |
| 8. Production readiness | Security review, backup/restore, monitoring, E2E, runbooks | Owner sign-off and live integration checklist complete |

## Technical requirements

- Establish lint, unit/integration test, and build checks in CI early.
- Build shared API error contract and date/money helpers before feature spread.
- Add indexes and transaction-capable test setup before high-impact writes.
- Use staging/test provider credentials until explicit production approval.

## Workflows

For each phase: refine contract → implement smallest vertical slice → test success and failure → review security/accessibility → deploy staging → obtain business sign-off. Database and API changes should remain backwards-compatible while frontend/backend deploy independently.

## Examples

Phase 4 release gate: with a pending registration, staff approval yields exactly one membership using stored plan details; approval replay yields no duplicate; payment status is unchanged; future date results in `upcoming`.

## Dependencies

Phase order follows component dependencies in [System Architecture](SYSTEM-ARCHITECTURE.md), contracts in [Database Design](DATABASE-DESIGN.md) and [API Documentation](API-DOCUMENTATION.md), and verification in [Testing Strategy](TESTING-STRATEGY.md).

## Implementation considerations

No phase should introduce real payment collection before signature verification, reconciliation, and refund handling exist. Delay marketing notifications and multi-gym capability. Track owner-confirmed assumptions alongside code review. The development roadmap itself is not a substitute for detailed task estimates.

## Acceptance criteria

- Every phase has a testable exit condition.
- Business-rule and security gates precede production.
- No phase depends on undocumented schema/API semantics.
- Production launch has owner confirmation for all assumptions affecting customer money or consent.
