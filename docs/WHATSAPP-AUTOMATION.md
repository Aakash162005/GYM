# WhatsApp Automation

## Purpose

Define opt-in, permitted operational notification behavior using the official Meta WhatsApp Cloud API.

## Scope

Transactional member notifications such as registration received, approval/rejection, upcoming start, payment receipt, and renewal reminders. Marketing campaigns and unsolicited messages are out of MVP scope.

## Functional requirements

- Record whether the user opted in, how/when, and the consent-policy version.
- Do not infer consent from possessing a phone number or creating an account.
- Check current consent immediately before sending.
- Respect opt-out promptly and suppress future sends.
- Use Meta-approved templates where required by current WhatsApp policy; manage template names/language in configuration.
- Store delivery attempts/results without exposing provider credentials.

## Technical requirements

Backend adapter calls Meta Graph API using server-only access token and configured phone-number ID. Webhook verification must follow Meta's current verification/signature requirements. Persist message log with user, event key, consent snapshot, template, provider ID, status, attempts, timestamps, and a sanitized failure code.

## Notification workflow

```mermaid
flowchart TD
  E[Business event committed] --> Q[Enqueue notification]
  Q --> C{Consent active now?}
  C -->|No| S[Skip and record reason]
  C -->|Yes| T{Approved template available?}
  T -->|No| F[Record configuration failure]
  T -->|Yes| M[Call Meta API]
  M --> W[Record provider response]
  W --> D[Process delivery callback]
```

Events are queued after the primary database transaction commits. The worker rechecks consent before dispatch, sends no more than once per idempotency key, and records status transitions. Delivery is asynchronous; an API acceptance response is not proof of delivery.

## Examples

Consent record: `{ "status": "opted_in", "source": "registration_form", "updatedAt": "UTC timestamp", "policyVersion": "v1" }`. Opt-out sets `status=opted_out` with timestamp/source; it does not erase the prior consent history. The exact checkbox copy and legal basis must be approved by the gym owner.

## Dependencies

Depends on user consent fields and message logs in [Database Design](DATABASE-DESIGN.md), member preference endpoint in [API Documentation](API-DOCUMENTATION.md), and event triggers in [Registration Workflow](REGISTRATION-WORKFLOW.md).

## Implementation considerations

Use only official Meta Cloud API endpoints. Confirm applicable regional privacy and messaging rules, template approval, retention, and opt-out semantics before launch. Avoid including sensitive payment details or unnecessary personal data in messages. Retry transient errors with bounded backoff; do not retry permanent policy/recipient failures blindly. Ensure staff can see failures without accessing tokens.

## Acceptance criteria

- A user with no consent or revoked consent receives no outbound message.
- Every attempt is logged, deduplicated, and traceable to a business event.
- Provider failures are visible and retry policy does not create duplicates.
- Templates, secrets, and webhook validation are configurable per environment.
