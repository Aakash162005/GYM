# Testing Strategy

## Purpose

Define test coverage that verifies SmartGym business invariants, integration safety, and user workflows.

## Scope

Unit, API/integration, frontend component, and end-to-end tests for MVP. Production provider behavior should be validated in sandbox/test mode before enabling live traffic.

## Functional requirements

- Test every confirmed business rule and important failure path.
- Test external integrations through adapters/mocks; separately test provider sandbox flows.
- Prevent tests from requiring production credentials or data.
- Validate accessibility and responsive behavior for critical forms.

## Test layers

| Layer | Coverage | Example tools (select during implementation) |
|---|---|---|
| Unit | Date calculations, state transitions, validators, permission policies | Vitest/Jest, Node test runner |
| API integration | Express routes + test MongoDB/replica set | Supertest, MongoDB Memory Server or isolated Atlas test DB |
| Frontend | Forms, routes, status rendering, error states | React Testing Library |
| E2E | Visitor registration, staff approval, member history | Playwright |
| Provider sandbox | Razorpay test order/webhook, Meta test number/templates | Provider sandbox/test setup |
| Security | AuthZ matrix, malformed input, rate limits, webhook signatures | Automated checks plus manual review |

## Example

For approval idempotency, create a pending registration with a 30-day plan and a future joining date, submit the approval request twice, then assert one approved registration, one upcoming membership, unchanged payment state, and a conflict or safe existing result for the repeated request.

## Critical test cases

1. Joining date today and future accepted; past or malformed date rejected using gym timezone.
2. Request begins `pending`; no membership exists before approval.
3. Approval creates one membership with correct inclusive end date; duplicate approval does not duplicate it.
4. Future membership stays `upcoming`; it becomes active only on/after start date and expires after end date.
5. Payment success changes payment only; it does not approve request or activate membership.
6. Invalid/replayed Razorpay webhook cannot forge or duplicate a payment.
7. Rejection retains a captured payment and starts auditable refund workflow.
8. Member cannot access another user's membership/payment via API or frontend route.
9. WhatsApp is suppressed without consent and after opt-out; delivery failures are logged and retry-safe.
10. Staff cannot manage plans/staff; admin can.

## Workflows

For a change, run focused unit tests and affected API/component tests; before release, run full suite, E2E smoke, migration/index checks, and provider sandbox verification. Seed test users/plans with factories and clean isolated test data without touching production.

## Technical requirements

Use deterministic clocks for membership boundaries and tests for DST/timezone behavior. Use a replica-set-capable test environment for transaction tests. Ensure webhook tests preserve raw-body signature verification. Test error-envelope shape and pagination boundaries.

## Dependencies

Cases derive from [Product Requirements](PRODUCT-REQUIREMENTS.md), [Registration Workflow](REGISTRATION-WORKFLOW.md), [Payment Integration](PAYMENT-INTEGRATION.md), and [Security Guidelines](SECURITY-GUIDELINES.md).

## Implementation considerations

Do not rely only on UI tests for security or business rules. Keep provider credentials in test-specific secrets. Avoid flaky time-based tests by injecting clock/timezone helpers. Define baseline coverage and CI thresholds after initial repository scaffolding.

## Acceptance criteria

- Every critical test case is automated or has an explicitly owned manual release check.
- CI runs lint, type/static checks if adopted, unit and integration tests.
- Production deployment is blocked on failing critical tests and migration/index readiness.
