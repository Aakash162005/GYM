# SmartGym REST API

## Purpose

Define the implementable REST contract for the SmartGym web application, including authentication, public registration, staff operations, member self-service, payment providers, notifications, reporting, and settings.

## Scope

Versioned JSON REST API with base path **`/api/v1`** for one physical gym. The canonical persistence model is [05-DATABASE-DESIGN.md](05-DATABASE-DESIGN.md). The API returns DTOs, not raw MongoDB documents.

## API-wide conventions

### Authentication and roles

Protected routes use `Authorization: Bearer <accessToken>`. Access JWTs are short-lived (initial target 15 minutes) and contain only `sub` (UserAccount ID), `role`, `authVersion`, `iat`, `exp`, and `jti`. Server checks signature, expiry, current account/profile status, role, and resource ownership on every request.

| Requirement | Contract |
|---|---|
| Public | No access token |
| Member | Active member account and linked Member profile |
| Staff | Active staff account and Admin profile |
| Admin | Active admin account and Admin profile |
| Provider | Verified Razorpay/Meta callback; never a user JWT |

Login and refresh return access JWT in JSON; registration creates an account/profile and the client then signs in. Refresh credentials rotate and are stored only as hashes in `UserAccount.refreshSessions`; browser receives `Secure; HttpOnly; SameSite=Lax` cookie. Keep access tokens in frontend memory. Refresh/logout require allowed `Origin` and `X-CSRF-Token`.

Public member signup activates the login account immediately in this MVP; registration approval still gates Membership creation. Email/phone verification and password recovery are not defined by the confirmed requirements and must not be implied until implemented.

### Headers and idempotency

| Header | Use |
|---|---|
| `Authorization` | Bearer access token on protected routes |
| `Content-Type` | `application/json` for JSON bodies |
| `Idempotency-Key` | Required for `POST /registrations`, Razorpay order creation, offline collection, refund initiation, and notification retry; 8–128 printable characters |
| `X-CSRF-Token` | Required for refresh/logout cookie-authenticated operations |
| `X-Request-Id` | Optional correlation ID; server generates one if missing |

Repeating an idempotency key with the same request fingerprint returns the original result. Reusing the key with a different payload returns `409 IDEMPOTENCY_KEY_REUSED`. Persist idempotency through database uniqueness/transaction logic, not memory cache.

### Pagination, filters, search, and sort

| Parameter | Rule |
|---|---|
| `page` | 1-based positive integer; default `1` |
| `limit` | Positive integer; default `20`, maximum `100` |
| `q` | Trimmed search string, maximum 100 characters; searches only documented fields |
| `status` | Comma-separated allowed state values for that resource |
| `from`, `to` | Inclusive `YYYY-MM-DD` dates in gym timezone; `from <= to` |
| `sort` | Allowlisted `field:asc` or `field:desc`; endpoint specifies fields |

Paged success shape:

```json
{
  "data": [],
  "pagination": { "page": 1, "limit": 20, "totalItems": 0, "totalPages": 0 }
}
```

For an empty result, `totalPages` is `0`. Never return unbounded member/payment history. Public plans include only `isPublished=true` and `isArchived=false`.

### Error format and status codes

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request is invalid",
    "details": [{ "field": "joiningDate", "message": "Must be today or later in gym timezone" }],
    "requestId": "req_01JEXAMPLE"
  }
}
```

| HTTP | Common code | Meaning |
|---:|---|---|
| 400 | `BAD_REQUEST`, `INVALID_QUERY` | Malformed JSON/path/query or unknown parameter |
| 401 | `UNAUTHENTICATED`, `INVALID_CREDENTIALS`, `TOKEN_EXPIRED` | Missing/invalid authentication |
| 403 | `FORBIDDEN`, `CSRF_FAILED` | Role, ownership, Origin, or CSRF check failed |
| 404 | `NOT_FOUND` | Absent resource or intentionally concealed resource |
| 409 | `CONFLICT`, `DUPLICATE_REGISTRATION`, `INVALID_STATE`, `IDEMPOTENCY_KEY_REUSED` | Unique-key or state transition conflict |
| 422 | `VALIDATION_ERROR` | Valid JSON but invalid field/business data |
| 429 | `RATE_LIMITED` | Limit reached; includes `Retry-After` |
| 500 | `INTERNAL_ERROR` | Unexpected failure; no stack trace returned |
| 503 | `DEPENDENCY_UNAVAILABLE` | Temporary provider/database outage |

Each route lists its likely errors; any route may return `500` for an unexpected failure. Malformed requests are `400`; field/business validation is `422`.

### Versioning, rate limits, and data conventions

- Breaking changes require `/api/v2`; add fields compatibly and never change an existing field's meaning/state in place.
- Suggested configurable limits: login 10 per 15 minutes per account/IP pair; registration 5 per hour per IP/account; public reads 120/minute/IP; staff routes 120/minute/account; order/refund/notification retries 10/minute/account/resource. Production limits must be distributed/shared and return `429` plus `Retry-After`.
- ObjectIds are lower-case 24-character hex strings. Business dates are `YYYY-MM-DD` in gym-local time; timestamps are UTC ISO-8601.
- Money uses integer **paise** only: `pricePaise`, `amountDuePaise`, `amountPaise`; currency is `INR`.
- Registration status is `pending|approved|rejected`; membership is `upcoming|active|expired|cancelled`; payment is `pending|partial|paid|overdue|refunded`. These are independent.
- Never return `passwordHash`, refresh hashes, other users' tokens, payment secrets, Meta tokens, or raw provider payloads.

## 1. Authentication

### `POST /api/v1/auth/register`

| Contract item | Definition |
|---|---|
| Purpose | Create member `UserAccount` and `Member` profile; creates no Registration/Membership. |
| Auth / role | Public |
| Parameters | No path/query; account uniqueness is enforced by the normalized phone index. |
| Body | `{ "fullName": "Asha Sharma", "mobileNumber": "1234567890", "password": "example-strong-password" }`; these are the only accepted fields. |
| Validation | Name 2–120 chars; mobile number is exactly 10 digits; password 12–128 characters. Reject country codes, email, WhatsApp consent, and all unknown fields. The server stores the mobile number in E.164 form with the India `+91` prefix, and assigns member role/status/number. WhatsApp consent remains `not_given` until the member opts in separately. |
| Success | `201`; `{ "data": { "user": { "id": "...", "role": "member", "status": "active" }, "member": { "id": "...", "memberNumber": "SG-000126", "fullName": "Asha Sharma" } } }`. The client signs in through `/auth/login` to obtain tokens. |
| Errors | `400 BAD_REQUEST`, `409 ACCOUNT_EXISTS`, `422 VALIDATION_ERROR`, `429 RATE_LIMITED`. |

### `POST /api/v1/auth/login`

| Contract item | Definition |
|---|---|
| Purpose | Authenticate by normalized email or phone and password. |
| Auth / role | Public |
| Parameters | No path/query. |
| Body | `{ "identifier": "1234567890", "password": "example-strong-password" }` or an email identifier for accounts that have one. |
| Validation | A 10-digit mobile identifier is normalized with the India `+91` prefix; otherwise require a bounded email/phone identifier. Account and linked profile must be active; use the same failure response to avoid account enumeration. |
| Success | `200`; access token JSON, rotated refresh cookie, and `{ "data": { "accessToken": "...", "tokenType": "Bearer", "expiresIn": 900, "user": { "id": "...", "role": "member" } } }`. |
| Errors | `401 INVALID_CREDENTIALS`, `403 ACCOUNT_DISABLED`, `429 RATE_LIMITED`. |

### `POST /api/v1/auth/refresh`

| Contract item | Definition |
|---|---|
| Purpose | Rotate a refresh session and issue a new access JWT. |
| Auth / role | Refresh cookie + CSRF/Origin; any active role |
| Parameters | No path/query. |
| Body | None; requires refresh cookie, `X-CSRF-Token`, and allowed `Origin` headers. |
| Validation | Hashed refresh session exists, unexpired/unrevoked; rotate atomically; reject replay. |
| Success | `200`; new access JWT and refresh cookie. |
| Errors | `401 INVALID_REFRESH_SESSION`, `403 CSRF_FAILED`, `429 RATE_LIMITED`. |

### `POST /api/v1/auth/logout`

| Contract item | Definition |
|---|---|
| Purpose | Revoke caller's refresh session and clear cookies. |
| Auth / role | Bearer token + refresh cookie/CSRF; any active role |
| Parameters | No path/query. |
| Body | None; requires refresh cookie and CSRF/Origin headers. |
| Validation | Revoke only caller's session; repeat is safe. |
| Success | `204 No Content`; clears refresh/CSRF cookies. |
| Errors | `401 UNAUTHENTICATED`, `403 CSRF_FAILED`. |

### `GET /api/v1/auth/me`

| Contract item | Definition |
|---|---|
| Purpose | Return authenticated account and safe linked profile summary. |
| Auth / role | Bearer; Member, Staff, or Admin |
| Parameters | No path/query. |
| Body | None. |
| Validation | Resolve from token account ID; never accept arbitrary account ID. |
| Success | `200`; `{ "data": { "user": { "id": "...", "role": "member", "email": "asha@example.test" }, "member": { "id": "...", "memberNumber": "SG-000126", "fullName": "Asha Sharma", "status": "active" } } }`. |
| Errors | `401 UNAUTHENTICATED`, `403 PROFILE_DISABLED`. |

## 2. Public website

### `GET /api/v1/public/gym`

| Contract item | Definition |
|---|---|
| Purpose | Public gym profile/content. |
| Auth / role | Public |
| Parameters | Optional `locale` query parameter. |
| Body | None. |
| Validation | `locale` must be allowlisted; return configured public values only. |
| Success | `200`; `{ "data": { "name": "SmartGym", "description": "Training for every level.", "timezone": "Asia/Kolkata", "contact": { "phone": "+919876543210", "email": "hello@example.test" } } }`; values are illustrative and content comes from deployment configuration. |
| Errors | `400 INVALID_QUERY`, `429 RATE_LIMITED`, `503 DEPENDENCY_UNAVAILABLE`. |

### `GET /api/v1/public/membership-plans`

| Contract item | Definition |
|---|---|
| Purpose | List selectable published plans. |
| Auth / role | Public |
| Parameters | `q`, `page`, `limit`, `sort` (`name`, `pricePaise`, `durationDays`). |
| Body | None. |
| Validation | Pagination bounds; query only published and non-archived plans. |
| Success | `200`; paged `{ "data": [{ "id": "...", "name": "Monthly Strength", "durationDays": 30, "pricePaise": 250000, "currency": "INR" }], "pagination": { "page": 1, "limit": 20, "totalItems": 1, "totalPages": 1 } }`. |
| Errors | `400 INVALID_QUERY`, `429 RATE_LIMITED`. |

### `GET /api/v1/public/membership-plans/:planId`

| Contract item | Definition |
|---|---|
| Purpose | Read one public plan detail. |
| Auth / role | Public |
| Parameters | Path `planId`; no query. |
| Body | None. |
| Validation | Valid ObjectId; plan published and not archived. |
| Success | `200`; `{ "data": { "id": "...", "name": "Monthly Strength", "description": "30-day gym access.", "durationDays": 30, "pricePaise": 250000, "currency": "INR" } }`. |
| Errors | `400 BAD_REQUEST`, `404 NOT_FOUND`. |

## 3. Online registration

### `POST /api/v1/registrations`

| Contract item | Definition |
|---|---|
| Purpose | Submit a member's registration request and create payment obligation for a non-zero plan. |
| Auth / role | Bearer; Member |
| Parameters | Required `Idempotency-Key`; no path/query. |
| Body | `{ "planId": "665abc1234567890abcdef21", "joiningDate": "2026-12-10", "paymentPreference": "online", "whatsappConsent": true }`; consent optional and clearly separate. |
| Validation | Published, non-archived plan; valid today/future gym-local date; preference `online|offline`; derive member from token and snapshot/price from database; reject client status/price. Enforce idempotency/active request key. |
| Success | `201`; `{ "data": { "registration": { "id": "...", "status": "pending", "joiningDate": "2026-12-10", "paymentPreference": "online", "paymentId": "..." }, "payment": { "id": "...", "status": "pending", "amountDuePaise": 250000, "currency": "INR" } } }`. Free plan: `paymentId` and `payment` are `null`. |
| Errors | `400 BAD_REQUEST`, `401 UNAUTHENTICATED`, `404 PLAN_NOT_FOUND`, `409 DUPLICATE_REGISTRATION|IDEMPOTENCY_KEY_REUSED`, `422 VALIDATION_ERROR`, `429 RATE_LIMITED`, `503 DEPENDENCY_UNAVAILABLE`. |

### `GET /api/v1/registrations/:registrationId`

| Contract item | Definition |
|---|---|
| Purpose | Read one request and safe linked payment summary. |
| Auth / role | Bearer; owning Member, Staff, or Admin |
| Parameters | Path `registrationId`; no query. |
| Body | None. |
| Validation | Valid ObjectId; member query includes authenticated Member ID. |
| Success | `200`; `{ "data": { "id": "...", "status": "pending", "joiningDate": "2026-12-10", "paymentPreference": "online", "payment": { "id": "...", "status": "pending", "amountDuePaise": 250000 }, "decision": null } }`. |
| Errors | `400 BAD_REQUEST`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND`. |

## 4. Admin registration management

### `GET /api/v1/admin/registrations`

| Contract item | Definition |
|---|---|
| Purpose | Search registration queue/history. |
| Auth / role | Bearer; Staff or Admin |
| Parameters | `status` (`pending,approved,rejected`), `from`, `to`, `q`, `page`, `limit`, `sort` (`createdAt`, `joiningDate`). |
| Body | None. |
| Validation | Allowlisted fields, ordered gym-local dates, bounded search/page size; search member name/number/email/phone only. |
| Success | `200`; `{ "data": [{ "id": "...", "status": "pending", "member": { "id": "...", "fullName": "Asha Sharma" }, "joiningDate": "2026-12-10", "paymentPreference": "online", "payment": { "status": "pending" } }], "pagination": { "page": 1, "limit": 20, "totalItems": 1, "totalPages": 1 } }`. |
| Errors | `400 INVALID_QUERY`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `429 RATE_LIMITED`. |

### `POST /api/v1/admin/registrations/:registrationId/approve`

| Contract item | Definition |
|---|---|
| Purpose | Approve pending registration and create at most one Membership from its stored plan/date snapshot. |
| Auth / role | Bearer; Staff or Admin |
| Parameters | Path `registrationId`; optional `Idempotency-Key`. |
| Body | `{ "note": "Application reviewed" }`; optional, max 500 chars. |
| Validation | Must be `pending`; approver's account/profile active; transaction conditionally updates Registration, creates Membership and AuditLog; payment status is not a precondition and is unchanged. |
| Success | `200`; `{ "data": { "registration": { "id": "...", "status": "approved" }, "membership": { "id": "...", "status": "upcoming", "startsOn": "2026-12-10", "endsOn": "2027-01-08" } } }`. |
| Errors | `400 BAD_REQUEST`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 INVALID_STATE`, `422 VALIDATION_ERROR`, `503 DEPENDENCY_UNAVAILABLE`. |

### `POST /api/v1/admin/registrations/:registrationId/reject`

| Contract item | Definition |
|---|---|
| Purpose | Reject a request without deleting it or payment evidence. |
| Auth / role | Bearer; Staff or Admin |
| Parameters | Path `registrationId`; no query. |
| Body | `{ "reason": "Unable to verify application details." }`; required 3–1000 chars. |
| Validation | Must be pending; record actor/time/reason. No Membership. If funds were collected, close further collection and require a verified refund flow. |
| Success | `200`; `{ "data": { "registration": { "id": "...", "status": "rejected" }, "membership": null, "payment": { "id": "...", "status": "paid", "isClosed": true } } }`. |
| Errors | `400 BAD_REQUEST`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 INVALID_STATE`, `422 VALIDATION_ERROR`. |

## 5. Members (staff operations)

### `GET /api/v1/admin/members`

| Contract item | Definition |
|---|---|
| Purpose | Search member directory. |
| Auth / role | Bearer; Staff or Admin |
| Parameters | `q`, `status` (`active,inactive,archived`), `page`, `limit`, `sort` (`fullName`, `joinedAt`). |
| Body | None. |
| Validation | Search allowlisted profile/account fields; no raw Mongo operators; paginate. |
| Success | `200`; `{ "data": [{ "id": "...", "memberNumber": "SG-000126", "fullName": "Asha Sharma", "status": "active" }], "pagination": { "page": 1, "limit": 20, "totalItems": 1, "totalPages": 1 } }`. |
| Errors | `400 INVALID_QUERY`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `429 RATE_LIMITED`. |

### `GET /api/v1/admin/members/:memberId`

| Contract item | Definition |
|---|---|
| Purpose | Read member profile and operational history summary. |
| Auth / role | Bearer; Staff or Admin |
| Parameters | Path `memberId`; no query. |
| Body | None. |
| Validation | Valid ObjectId; return only approved account fields. |
| Success | `200`; `{ "data": { "id": "...", "memberNumber": "SG-000126", "fullName": "Asha Sharma", "status": "active", "whatsappConsent": { "status": "opted_in" }, "memberships": [], "payments": [] } }`. |
| Errors | `400 BAD_REQUEST`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND`. |

### `PATCH /api/v1/admin/members/:memberId`

| Contract item | Definition |
|---|---|
| Purpose | Correct allowed member fields or change profile active state. |
| Auth / role | Bearer; Staff or Admin |
| Parameters | Path `memberId`; no query. |
| Body | Partial allowlist, e.g. `{ "fullName": "Asha Sharma", "status": "inactive" }`. |
| Validation | Reject immutable/member number/account/role/password/consent history/money fields; status `active|inactive|archived`; write AuditLog. |
| Success | `200`; updated safe member DTO. |
| Errors | `400 BAD_REQUEST`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `422 VALIDATION_ERROR`. |

## 6. Membership plans

### `GET /api/v1/admin/membership-plans`

| Contract item | Definition |
|---|---|
| Purpose | List all plans, including unpublished/archived plans for staff. |
| Auth / role | Bearer; Staff or Admin |
| Parameters | `q`, `isPublished`, `isArchived`, `page`, `limit`, `sort` (`name`, `pricePaise`, `durationDays`). |
| Body | None. |
| Validation | Boolean query values must be `true|false`; allowlisted sort. |
| Success | `200`; `{ "data": [{ "id": "...", "name": "Monthly Strength", "durationDays": 30, "pricePaise": 250000, "currency": "INR", "isPublished": true, "isArchived": false }], "pagination": { "page": 1, "limit": 20, "totalItems": 1, "totalPages": 1 } }`. |
| Errors | `400 INVALID_QUERY`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`. |

### `POST /api/v1/admin/membership-plans`

| Contract item | Definition |
|---|---|
| Purpose | Create a plan. |
| Auth / role | Bearer; Admin |
| Parameters | No path/query. |
| Body | `{ "name": "Monthly Strength", "description": "30-day gym access.", "durationDays": 30, "pricePaise": 250000, "currency": "INR", "isPublished": true }`. |
| Validation | Name 2–100 chars; positive integer duration; non-negative safe integer paise; currency `INR`; boolean publication. |
| Success | `201`; `{ "data": { "id": "...", "name": "Monthly Strength", "durationDays": 30, "pricePaise": 250000, "currency": "INR", "isPublished": true, "isArchived": false } }`. |
| Errors | `400 BAD_REQUEST`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `409 PLAN_NAME_EXISTS`, `422 VALIDATION_ERROR`. |

### `PATCH /api/v1/admin/membership-plans/:planId`

| Contract item | Definition |
|---|---|
| Purpose | Edit current offering without changing historical snapshots. |
| Auth / role | Bearer; Admin |
| Parameters | Path `planId`; no query. |
| Body | Partial allowlist of `name`, `description`, `durationDays`, `pricePaise`, `isPublished`. |
| Validation | Same rules as create; reject unknown fields; snapshot history unchanged; audit plan edits. |
| Success | `200`; `{ "data": { "id": "...", "name": "Monthly Strength", "durationDays": 30, "pricePaise": 250000, "currency": "INR", "isPublished": true, "isArchived": false } }`. |
| Errors | `400 BAD_REQUEST`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 PLAN_NAME_EXISTS`, `422 VALIDATION_ERROR`. |

### `POST /api/v1/admin/membership-plans/:planId/archive`

| Contract item | Definition |
|---|---|
| Purpose | Stop offering a plan while retaining its references. |
| Auth / role | Bearer; Admin |
| Parameters | Path `planId`; no query. |
| Body | None. |
| Validation | Valid ObjectId; set `isArchived=true`, `isPublished=false`; never hard-delete. |
| Success | `200`; `{ "data": { "id": "...", "isArchived": true, "isPublished": false } }`. |
| Errors | `400 BAD_REQUEST`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND`. |

## 7. Memberships

### `GET /api/v1/admin/memberships`

| Contract item | Definition |
|---|---|
| Purpose | Search all membership periods for operations. |
| Auth / role | Bearer; Staff or Admin |
| Parameters | `status` (`upcoming,active,expired,cancelled`), `memberId`, `from`, `to`, `page`, `limit`, `sort` (`startsOn`, `endsOn`). |
| Body | None. |
| Validation | Valid date range/status/ObjectId; recalculate date-derived status before response. |
| Success | `200`; `{ "data": [{ "id": "...", "memberId": "...", "status": "upcoming", "startsOn": "2026-12-10", "endsOn": "2027-01-08", "planSnapshot": { "planName": "Monthly Strength", "durationDays": 30, "pricePaise": 250000, "currency": "INR" } }], "pagination": { "page": 1, "limit": 20, "totalItems": 1, "totalPages": 1 } }`. |
| Errors | `400 INVALID_QUERY`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`. |

### `GET /api/v1/member/memberships`

| Contract item | Definition |
|---|---|
| Purpose | List caller's own membership history. |
| Auth / role | Bearer; Member |
| Parameters | Optional `status`, `page`, `limit`, `sort=startsOn:desc|asc`. |
| Body | None. |
| Validation | Member ID derived from token; reject/ignore memberId query; recalculate status. |
| Success | `200`; `{ "data": [{ "id": "...", "status": "upcoming", "startsOn": "2026-12-10", "endsOn": "2027-01-08", "planSnapshot": { "planName": "Monthly Strength", "durationDays": 30, "pricePaise": 250000, "currency": "INR" }, "renewalOfMembershipId": null }], "pagination": { "page": 1, "limit": 20, "totalItems": 1, "totalPages": 1 } }`. |
| Errors | `400 INVALID_QUERY`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`. |

### `POST /api/v1/admin/memberships/:membershipId/cancel`

| Contract item | Definition |
|---|---|
| Purpose | Cancel a membership without deleting history. |
| Auth / role | Bearer; Admin |
| Parameters | Path `membershipId`; no query. |
| Body | `{ "reason": "Member requested cancellation." }`; required, 3–1000 chars. |
| Validation | Existing non-cancelled membership; set status/time/reason and audit atomically. Refund requires separate Payment workflow. |
| Success | `200`; `{ "data": { "id": "...", "status": "cancelled", "cancelledAt": "2026-12-02T04:30:00.000Z" } }`. |
| Errors | `400 BAD_REQUEST`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 INVALID_STATE`, `422 VALIDATION_ERROR`. |

## 8. Payments

### `POST /api/v1/payments/razorpay/orders`

| Contract item | Definition |
|---|---|
| Purpose | Create provider order for caller's eligible online registration. |
| Auth / role | Bearer; owning Member |
| Parameters | Required `Idempotency-Key`; no path/query. |
| Body | `{ "registrationId": "665abc1234567890abcdef51" }`. |
| Validation | Registration belongs to caller, preference is online, request not rejected, Payment exists/open. Derive amount/currency from Payment, never body; idempotent. |
| Success | `201`; `{ "data": { "orderId": "order_example", "paymentId": "...", "amountPaise": 250000, "currency": "INR", "keyId": "rzp_public_key_id" } }`; key ID is public, never the secret. |
| Errors | `400 BAD_REQUEST`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 INVALID_STATE|IDEMPOTENCY_KEY_REUSED`, `422 VALIDATION_ERROR`, `503 DEPENDENCY_UNAVAILABLE`. |

### `POST /api/v1/admin/payments/:paymentId/transactions`

| Contract item | Definition |
|---|---|
| Purpose | Record an offline collection against an existing Payment obligation. |
| Auth / role | Bearer; Staff or Admin |
| Parameters | Path `paymentId`; required `Idempotency-Key`. |
| Body | `{ "kind": "collection", "amountPaise": 100000, "method": "cash", "receiptNumber": "RCPT-00125" }`. |
| Validation | Payment channel must be `offline`; method `cash|card|bank_transfer|other`; positive integer amount; payment open; actor from token; prevent over-collection absent approved policy; append transaction/recompute status/audit; client cannot set totals/status. |
| Success | `201`; `{ "data": { "paymentId": "...", "status": "partial", "amountDuePaise": 250000, "amountCollectedPaise": 100000, "amountRefundedPaise": 0, "transaction": { "id": "...", "state": "succeeded", "method": "cash", "amountPaise": 100000 } } }`. |
| Errors | `400 BAD_REQUEST`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 INVALID_STATE|IDEMPOTENCY_KEY_REUSED`, `422 VALIDATION_ERROR`. |

### `GET /api/v1/admin/payments`

| Contract item | Definition |
|---|---|
| Purpose | Search payment obligations and transaction summaries. |
| Auth / role | Bearer; Staff or Admin |
| Parameters | `status` (`pending,partial,paid,overdue,refunded`), `memberId`, `from`, `to`, `q`, `page`, `limit`, `sort` (`createdAt`, `dueOn`). |
| Body | None. |
| Validation | Allowlisted query; gym-local dates; recalculate status from ledger when needed. |
| Success | `200`; `{ "data": [{ "id": "...", "status": "partial", "amountDuePaise": 250000, "amountCollectedPaise": 100000, "amountRefundedPaise": 0, "currency": "INR", "channel": "offline" }], "pagination": { "page": 1, "limit": 20, "totalItems": 1, "totalPages": 1 } }`. |
| Errors | `400 INVALID_QUERY`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`. |

### `POST /api/v1/admin/payments/:paymentId/refunds`

| Contract item | Definition |
|---|---|
| Purpose | Initiate full/partial refund of captured funds. |
| Auth / role | Bearer; Admin |
| Parameters | Path `paymentId`; required `Idempotency-Key`. |
| Body | `{ "amountPaise": 100000, "reason": "Registration rejected" }`. |
| Validation | Positive integer not greater than refundable balance; reason 3–1000 chars; provider refund is not successful until verified; audit request. |
| Success | `202`; `{ "data": { "paymentId": "...", "status": "paid", "refund": { "transactionId": "...", "state": "initiated", "amountPaise": 100000 } } }` for a previously paid obligation. Payment status reflects verified ledger entries only; it is recalculated when refund success is confirmed. |
| Errors | `400 BAD_REQUEST`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 INVALID_STATE|IDEMPOTENCY_KEY_REUSED`, `422 VALIDATION_ERROR`, `503 DEPENDENCY_UNAVAILABLE`. |

## 9. Member portal

### `GET /api/v1/member/profile`

| Contract item | Definition |
|---|---|
| Purpose | Read caller's own profile. |
| Auth / role | Bearer; Member |
| Parameters | No path/query. |
| Body | None. |
| Validation | Resolve from token; no arbitrary member ID. |
| Success | `200`; `{ "data": { "id": "...", "memberNumber": "SG-000126", "fullName": "Asha Sharma", "whatsappConsent": { "status": "opted_out", "updatedAt": null } } }`. |
| Errors | `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND`. |

### `PATCH /api/v1/member/profile`

| Contract item | Definition |
|---|---|
| Purpose | Update caller's editable profile fields. |
| Auth / role | Bearer; Member |
| Parameters | No path/query. |
| Body | Partial allowlist, e.g. `{ "fullName": "Asha Sharma", "address": { "line1": "12 Example Road", "city": "Pune", "countryCode": "IN" } }`. |
| Validation | Reject role/status/member number/account ID/password/consent/history/money; validate fields; email/phone changes require a separately designed verification flow and are not accepted here. |
| Success | `200`; `{ "data": { "id": "...", "memberNumber": "SG-000126", "fullName": "Asha Sharma", "address": { "line1": "12 Example Road", "city": "Pune", "countryCode": "IN" } } }`. |
| Errors | `400 BAD_REQUEST`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `422 VALIDATION_ERROR`. |

### `GET /api/v1/member/payments`

| Contract item | Definition |
|---|---|
| Purpose | List caller's own payment obligations and ledger summaries. |
| Auth / role | Bearer; Member |
| Parameters | Optional `status`, `page`, `limit`, `sort=createdAt:desc`. |
| Body | None. |
| Validation | Member ID from token; return safe provider summaries only. |
| Success | `200`; `{ "data": [{ "id": "...", "status": "paid", "amountDuePaise": 250000, "amountCollectedPaise": 250000, "amountRefundedPaise": 0, "currency": "INR" }], "pagination": { "page": 1, "limit": 20, "totalItems": 1, "totalPages": 1 } }`. |
| Errors | `400 INVALID_QUERY`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`. |

### `PATCH /api/v1/member/whatsapp-consent`

| Contract item | Definition |
|---|---|
| Purpose | Set/revoke own WhatsApp consent. |
| Auth / role | Bearer; Member |
| Parameters | No path/query. |
| Body | `{ "status": "opted_out" }` or `{ "status": "opted_in", "policyVersion": "v1" }`. |
| Validation | Status `opted_in|opted_out`; server sets source/time/actor and appends history; opt-in requires policy version; queued sends recheck consent. |
| Success | `200`; `{ "data": { "status": "opted_out", "updatedAt": "2026-12-02T04:30:00.000Z" } }`. |
| Errors | `400 BAD_REQUEST`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `422 VALIDATION_ERROR`. |

## 10. Dashboard analytics

### `GET /api/v1/admin/dashboard/summary`

| Contract item | Definition |
|---|---|
| Purpose | Return operational KPI summaries. |
| Auth / role | Bearer; Staff or Admin |
| Parameters | Optional `from`, `to`; defaults to current gym-local month; max range 366 days. |
| Body | None. |
| Validation | Ordered date range; collected revenue uses verified successful ledger entries; membership count uses date-derived status. |
| Success | `200`; `{ "data": { "period": { "from": "2026-12-01", "to": "2026-12-31" }, "registrations": { "pending": 8, "approved": 14, "rejected": 2 }, "memberships": { "upcoming": 3, "active": 112, "expired": 19, "cancelled": 1 }, "payments": { "pending": 4, "partial": 2, "paid": 107, "overdue": 1, "refunded": 0, "collectedPaise": 26750000 } } }`. |
| Errors | `400 INVALID_QUERY`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `503 DEPENDENCY_UNAVAILABLE`. |

## 11. WhatsApp notifications

### `GET /api/v1/admin/notifications`

| Contract item | Definition |
|---|---|
| Purpose | Inspect queue/delivery outcomes. |
| Auth / role | Bearer; Staff or Admin |
| Parameters | `status`, `memberId`, `from`, `to`, `page`, `limit`, `sort=createdAt:desc`. |
| Body | None. |
| Validation | Status allowlisted; sanitize provider errors/payloads. |
| Success | `200`; `{ "data": [{ "id": "...", "eventType": "registration_received", "templateName": "registration_received_v1", "status": "delivered", "attemptCount": 1, "deliveredAt": "2026-12-02T04:30:00.000Z" }], "pagination": { "page": 1, "limit": 20, "totalItems": 1, "totalPages": 1 } }`. |
| Errors | `400 INVALID_QUERY`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`. |

### `POST /api/v1/admin/notifications/:notificationId/retry`

| Contract item | Definition |
|---|---|
| Purpose | Requeue a retryable failed notification. |
| Auth / role | Bearer; Admin |
| Parameters | Path `notificationId`; required `Idempotency-Key`. |
| Body | Optional `{ "reason": "Transient provider error confirmed" }`. |
| Validation | Retryable state only; bounded attempts; recheck current consent before send; never retry permanent recipient/policy failure. |
| Success | `202`; `{ "data": { "id": "...", "status": "queued", "attemptCount": 2 } }`. |
| Errors | `400 BAD_REQUEST`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 INVALID_STATE`, `422 VALIDATION_ERROR`, `503 DEPENDENCY_UNAVAILABLE`. |

## 12. Reports

### `GET /api/v1/admin/reports/memberships`

| Contract item | Definition |
|---|---|
| Purpose | Summarize membership counts by lifecycle status/plan. |
| Auth / role | Bearer; Staff or Admin |
| Parameters | Required `from`, `to`; optional `planId`; maximum 366 days. |
| Body | None. |
| Validation | Inclusive gym-local dates; allowlisted grouping; status calculated at report date. |
| Success | `200`; `{ "data": { "from": "2026-12-01", "to": "2026-12-31", "countsByStatus": { "upcoming": 3, "active": 112, "expired": 19, "cancelled": 1 }, "byPlan": [] } }`. |
| Errors | `400 INVALID_QUERY`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `422 VALIDATION_ERROR`. |

### `GET /api/v1/admin/reports/payments`

| Contract item | Definition |
|---|---|
| Purpose | Summarize obligations and verified collections/refunds. |
| Auth / role | Bearer; Staff or Admin |
| Parameters | Required `from`, `to`; optional payment `status`, `channel`; maximum 366 days. |
| Body | None. |
| Validation | Include only successful ledger entries in collection totals; pending orders are not revenue; integer paise. |
| Success | `200`; `{ "data": { "from": "2026-12-01", "to": "2026-12-31", "countsByStatus": { "pending": 4, "partial": 2, "paid": 107, "overdue": 1, "refunded": 0 }, "collectedPaise": 26750000, "refundedPaise": 100000 } }`. |
| Errors | `400 INVALID_QUERY`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `422 VALIDATION_ERROR`. |

## 13. Settings

No `Settings` collection exists in the approved schema. Gym timezone, public contact/content, and provider configuration are deployment-managed. These endpoints expose safe configuration views only; they do not let an admin mutate hosting environment variables.

### `GET /api/v1/public/settings`

| Contract item | Definition |
|---|---|
| Purpose | Return non-sensitive runtime settings used by public pages/forms. |
| Auth / role | Public |
| Parameters | No path/query. |
| Body | None. |
| Validation | Allowlist public values; never expose tokens, provider secrets, database URI, or internal flags. |
| Success | `200`; `{ "data": { "gymTimezone": "Asia/Kolkata", "currency": "INR", "registrationEnabled": true } }`. |
| Errors | `503 DEPENDENCY_UNAVAILABLE` if required configuration is invalid. |

### `GET /api/v1/admin/settings`

| Contract item | Definition |
|---|---|
| Purpose | Show safe operational configuration. |
| Auth / role | Bearer; Admin |
| Parameters | No path/query. |
| Body | None. |
| Validation | Project safe flags/timezone/currency only; mask credentials. |
| Success | `200`; `{ "data": { "gymTimezone": "Asia/Kolkata", "currency": "INR", "registrationEnabled": true, "integrations": { "razorpayConfigured": true, "whatsappConfigured": false } } }`. |
| Errors | `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `503 DEPENDENCY_UNAVAILABLE`. |

Any mutable settings feature requires a schema addition and migration before adding write endpoints.

## 14. Webhooks

### `POST /api/v1/webhooks/razorpay`

| Contract item | Definition |
|---|---|
| Purpose | Receive Razorpay payment/refund events and update Payment ledger state. |
| Auth / role | Provider; validate `X-Razorpay-Signature`, no JWT |
| Parameters | No path/query; preserve raw request body. |
| Body | Provider event JSON. |
| Validation | Verify HMAC against exact raw bytes before trusting/parsing payload; bound body size; allowlist supported events; dedupe event/payment/refund IDs; update transaction/Payment in a DB transaction; never approve Registration or activate Membership. |
| Success | `200`; `{ "received": true }` after durable processing/queueing. |
| Errors | `400 INVALID_SIGNATURE|INVALID_WEBHOOK`, `413 PAYLOAD_TOO_LARGE`, `500`/`503` retryable failures. Do not acknowledge transient failure before durable record. |

### `GET /api/v1/webhooks/whatsapp`

| Contract item | Definition |
|---|---|
| Purpose | Complete Meta webhook endpoint verification. |
| Auth / role | Provider verify token in query; no JWT |
| Parameters | `hub.mode`, `hub.verify_token`, `hub.challenge`. |
| Body | No body. |
| Validation | `hub.mode=subscribe`; constant-time token compare; never log token. |
| Success | `200 text/plain` with exact `hub.challenge`. |
| Errors | `400` missing/invalid parameters, `403` invalid verify token. |

### `POST /api/v1/webhooks/whatsapp`

| Contract item | Definition |
|---|---|
| Purpose | Receive Meta WhatsApp delivery/read/failure callbacks. |
| Auth / role | Provider; validate Meta signature per configured Cloud API scheme; no JWT |
| Parameters | No path/query; preserve raw request body. |
| Body | Meta callback payload. |
| Validation | Verify signature before processing; accept known message IDs/status events; dedupe; update only matching Notification; store sanitized provider error. |
| Success | `200`; `{ "received": true }` after durable recording. |
| Errors | `400 INVALID_SIGNATURE|INVALID_WEBHOOK`, `413 PAYLOAD_TOO_LARGE`, `500`/`503` retryable failures. |

## Idempotency, transactions, and implementation requirements

- Registration uses `Idempotency-Key`, unique `Registrations.idempotencyKey`, and `activeRequestKey`. Duplicate pending/approved requests for the same member/plan/date return `409 DUPLICATE_REGISTRATION`.
- Approval conditionally transitions only `pending` requests and creates one Membership in a MongoDB transaction; unique `Membership.registrationId` is the concurrency guard.
- Payment/order/refund endpoints create durable attempts; verified webhook retries are deduplicated and update payment ledger only. Razorpay captures must match a stored order reservation and its exact amount; refund events must match the stored provider refund ID.
- Insert AuditLogs with state changes in the same transaction when practical. Enqueue Notification/outbox row transactionally and dispatch after commit; recheck consent immediately before sending.
- MongoDB transactions require a replica set. An aborted transaction is an error, never a success-shaped response.
- Implement route → controller → service → Mongoose boundaries. Validate IDs, body/query schemas, role/ownership, and transitions server-side; never pass user objects directly to Mongo filters/updates.
- Preserve raw webhook bytes for signature verification. Add OpenAPI 3 schemas and contract tests during implementation.

## Dependencies

Database fields/statuses: [05-DATABASE-DESIGN.md](05-DATABASE-DESIGN.md). Business flows: [REGISTRATION-WORKFLOW.md](REGISTRATION-WORKFLOW.md), [PAYMENT-INTEGRATION.md](PAYMENT-INTEGRATION.md), [AUTHENTICATION-AUTHORIZATION.md](AUTHENTICATION-AUTHORIZATION.md), and [WHATSAPP-AUTOMATION.md](WHATSAPP-AUTOMATION.md).

## Functional requirements

- Public visitors can browse published plans; a member submits a registration for today or a future joining date and selects online or offline payment.
- Staff/admin approval is mandatory; only approval creates a Membership.
- Member reads are owner-scoped; staff/admin reads and writes are role-protected.
- Membership and payment histories are retained; Membership renewal creates a new term.
- Payment state is updated from verified ledger events and never implies registration approval or membership activation.
- WhatsApp delivery is consent-checked at send time, with callbacks recorded against Notifications.

## Implementation considerations

- Keep route → controller → service → Mongoose boundaries. Controllers validate/serialize; services enforce transitions, ownership, idempotency, transaction scope, and auditing.
- Validate ObjectIds before queries and never pass user-controlled objects directly into MongoDB filters/updates.
- Preserve raw webhook bytes for signature verification, using provider-specific middleware before general JSON parsing.
- Scope member database queries by authenticated Member ID; populate only response fields and never credential/session subdocuments.
- Add OpenAPI 3 schemas and contract tests from these contracts. Test duplicate requests, stale state transitions, webhook replay, role matrix, and date boundaries.
- Do not add a Settings collection or expose secret configuration without an approved database/API design change.

## Acceptance criteria

- Every endpoint above includes method/path, purpose, auth/role, parameters/body, validation, success, errors, and status codes.
- All routes use `/api/v1` and DTO fields/statuses match [05-DATABASE-DESIGN.md](05-DATABASE-DESIGN.md).
- Registration, membership, and payment states remain independent and use only their canonical enums.
- Member access is scoped to the authenticated member; staff/admin permissions are enforced server-side.
- Signature validation, idempotency, rate limits, pagination bounds, and the common error envelope have API tests.