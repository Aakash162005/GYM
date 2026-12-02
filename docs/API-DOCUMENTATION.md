# API Documentation

## Purpose

Provide a short entry point to the complete, versioned SmartGym REST API contract.

## Scope

The canonical API base path is `/api/v1`. All endpoint details, request/response examples, roles, validation, status codes, security rules, and webhook behavior are maintained in [06-API-DOCUMENTATION.md](06-API-DOCUMENTATION.md).

## Functional requirements

The API serves authentication, public membership-plan browsing, online registration, admin registration decisions, member/staff operations, memberships, payments, member self-service, dashboard analytics, notifications, reports, settings, and provider webhooks.

## Technical requirements

- Protected routes use short-lived JWT access tokens; refresh sessions rotate in secure cookies.
- Validate all path/query/body values and enforce role and record ownership in the API.
- Use common pagination, allowlisted filters/sorting, and the shared JSON error envelope defined in the canonical API document.
- Use integer paise for INR amounts; the API exposes canonical registration, membership, and payment status enums from [05-DATABASE-DESIGN.md](05-DATABASE-DESIGN.md).
- Verify provider signatures against raw webhook bodies and process events idempotently.

## Workflow and example

Member registration returns a `pending` Registration and a separate Payment obligation. Staff approval creates a Membership in a MongoDB transaction; a verified payment webhook updates the Payment ledger only.

## Dependencies

The API contract depends on [05-DATABASE-DESIGN.md](05-DATABASE-DESIGN.md), [REGISTRATION-WORKFLOW.md](REGISTRATION-WORKFLOW.md), [PAYMENT-INTEGRATION.md](PAYMENT-INTEGRATION.md), and [AUTHENTICATION-AUTHORIZATION.md](AUTHENTICATION-AUTHORIZATION.md).

## Implementation considerations

Treat [06-API-DOCUMENTATION.md](06-API-DOCUMENTATION.md) as the endpoint source of truth. Do not copy stale endpoint definitions into this summary. Generate OpenAPI schemas and contract tests from the canonical route specifications during implementation.

## Acceptance criteria

- All application endpoints are documented in the canonical numbered API document.
- Routes use `/api/v1` and match the database model and role policy.
- No endpoint allows payment updates to approve registrations or activate memberships.
