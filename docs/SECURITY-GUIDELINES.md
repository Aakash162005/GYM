# Security Guidelines

## Purpose

Set minimum application and operational security controls for member, staff, and payment data.

## Scope

Threat prevention across browser, API, database, authentication, payment webhooks, and messaging integration. This is implementation guidance, not a certification or legal opinion.

## Functional requirements

- Enforce least privilege, role checks, and resource ownership on the server.
- Protect personal and payment metadata; do not collect/store card data.
- Keep secrets out of client builds, source control, logs, and docs.
- Record sensitive administrative actions.
- Respect consent before messaging.

## Technical requirements

| Area | Required controls |
|---|---|
| Transport | TLS/HTTPS, secure cookies, HSTS at production edge |
| Authentication | bcrypt password hashing, short-lived JWT, refresh rotation/revocation, rate limits |
| Authorization | Deny by default; middleware plus service-level ownership checks |
| Input | Schema validation, output encoding, query allowlists, request-size limits |
| MongoDB | Atlas network controls, least-privilege DB user, TLS, backups, no public unrestricted access |
| API | Strict CORS origins, security headers, CSRF protection for cookie flows, throttling |
| Razorpay | Verify exact-body webhook signature, idempotency, secret rotation, no card storage |
| Meta | Server-only access token, verified callbacks, current consent check |
| Logging | Redact credentials, tokens, personal details, and sensitive payloads |
| Dependencies | Lockfiles, automated vulnerability scanning, timely supported-version updates |

## Workflows and examples

For every resource lookup, derive ownership from authenticated identity and query by both resource ID and owner ID. For an admin action, verify role before mutation and record actor, resource, action, timestamp, and safe request ID. For a webhook, verify signature before parsing/trusting event fields, deduplicate, then atomically update only the relevant payment/message state.

## Dependencies

Apply alongside [Authentication & Authorization](AUTHENTICATION-AUTHORIZATION.md), [Payment Integration](PAYMENT-INTEGRATION.md), and [WhatsApp Automation](WHATSAPP-AUTOMATION.md).

## Implementation considerations

Maintain a threat model and incident-response contact/process before production. Define data retention/deletion, privacy notice, consent wording, backup retention, and breach notification requirements with qualified stakeholders. Restrict production data access; use synthetic data in development. Avoid detailed error messages that enable account enumeration.

## Acceptance criteria

- No credentials or personal data appear in committed files or frontend bundles.
- Authorization tests cover each role and cross-user access.
- Payment and Meta webhooks reject invalid signatures and handle duplicates.
- Production configuration has TLS, restricted CORS, database access controls, backups, and monitoring.
