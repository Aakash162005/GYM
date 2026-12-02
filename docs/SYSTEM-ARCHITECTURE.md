# System Architecture

## Purpose

Describe SmartGym's runtime components, trust boundaries, data ownership, and integration responsibilities.

## Scope

Logical and deployment architecture for the single-gym MVP. Vendor-specific operational setup is in [Deployment Guide](DEPLOYMENT-GUIDE.md).

## Architecture overview

```mermaid
flowchart LR
  Browser[Visitor / Member / Staff browser]
  FE[React SPA on Vercel]
  API[Express REST API on Render]
  DB[(MongoDB Atlas)]
  RZ[Razorpay]
  META[Meta WhatsApp Cloud API]
  Browser -->|HTTPS| FE
  FE -->|JSON API + JWT| API
  RZ -->|Signed webhook| API
  API -->|Mongoose over TLS| DB
  API -->|Order / verify / refund operations| RZ
  API -->|Consent-gated template messages| META
```

## Components and responsibilities

| Component | Responsibility | Must not own |
|---|---|---|
| React SPA | Route rendering, form UX, API calls, presentation state | Authorization decisions, prices, payment truth |
| Express API | Authentication, validation, business rules, access checks, API response contract | Frontend presentation |
| MongoDB Atlas | Durable records, indexes, uniqueness constraints | Business workflows or provider callbacks |
| Razorpay adapter | Create orders, verify signatures, normalize provider events, refunds | Membership lifecycle |
| WhatsApp adapter | Consent-gated template submission and normalized delivery state | Consent policy decisions |
| Scheduler/worker (MVP option) | Retry messages, reconcile payments, expire memberships | Creating unapproved memberships |

## Functional requirements

- Public catalog endpoints expose only published plans and public gym settings.
- Authenticated API endpoints enforce role and record ownership on every request.
- Registration approval is an atomic, idempotent business operation that creates a membership snapshot.
- Payment webhook processing is signature-checked and idempotent.
- All timestamps are stored in UTC; business dates use the configured gym timezone.
- External integrations are isolated behind service adapters for testability.

## Technical requirements

Use JSON over HTTPS under `/api/v1`, matching [06-API-DOCUMENTATION.md](06-API-DOCUMENTATION.md) and [05-DATABASE-DESIGN.md](05-DATABASE-DESIGN.md). Structure the backend as routes → controllers → services → Mongoose models/integration adapters. Controllers handle transport concerns; services own workflows and transactions. Validate input at the API boundary and centralize error handling. Use request IDs and structured logs without passwords, access tokens, payment secrets, or unnecessary personal data. Configure CORS to known frontend origins.

## Key workflows

### Registration approval

```mermaid
sequenceDiagram
  participant Staff
  participant API
  participant DB
  Staff->>API: POST /api/v1/admin/registrations/{id}/approve
  API->>API: Authenticate, authorize, validate state
  API->>DB: Atomically mark approved + create membership snapshot
  DB-->>API: Persisted result
  API-->>Staff: Registration and membership DTO
  API->>API: Queue optional consent-checked notification
```

### Razorpay payment

The browser asks the API to create an order for an eligible online registration. The API derives amount and currency from the server-side `Payment.amountDuePaise` obligation created from the registration's plan snapshot. Razorpay checkout returns client data, but only a verified webhook (or server-side reconciliation) appends a successful payment transaction and recalculates Payment status. It never approves the registration or changes membership status.

## Examples

Recommended internal boundaries: `registrationService.approve(id, actor)`, `paymentService.createOrder(registrationId, actor)`, `paymentService.processWebhook(rawBody, signature)`, and `whatsappService.enqueue(event)`. These names are illustrative contracts, not existing code.

## Dependencies

The architecture uses the shared status definitions and schemas in [05-DATABASE-DESIGN.md](05-DATABASE-DESIGN.md), endpoints in [06-API-DOCUMENTATION.md](06-API-DOCUMENTATION.md), and controls in [Security Guidelines](SECURITY-GUIDELINES.md).

## Implementation considerations

The MVP can begin as a modular monolith; do not split into microservices. If asynchronous workers are initially unavailable, persist outbound work and provide a safe retry mechanism rather than sending before the primary transaction commits. MongoDB transactions require a replica set (Atlas provides this); keep approval transaction scope small. Design webhook processing for duplicate and out-of-order events.

## Acceptance criteria

- Every component has a clear responsibility and trust boundary.
- Frontend cannot set payment/membership truth.
- Approval, webhook, and notification side effects have idempotency/recovery strategies.
- Production secrets and provider credentials exist only in backend runtime configuration.
