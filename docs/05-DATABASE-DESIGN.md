# SmartGym MongoDB Database Design

## Purpose

Specify the implementable MongoDB/Mongoose data model for SmartGym. This document is the detailed schema authority for collection names, fields, references, indexes, money representation, and lifecycle state calculations.

## Scope

The schema supports one physical gym, public registration, mandatory staff approval, membership renewals, online and offline payments, member self-service, WhatsApp notifications with consent, and administrative audit history.

The nine logical collections are **Admins, Members, UserAccounts, MembershipPlans, Memberships, Registrations, Payments, Notifications, and AuditLogs**. In the examples below, `model` is the Mongoose model name and `collection` is the exact lower-case physical collection name. Mongoose model names are singular PascalCase; physical collections are explicitly configured to avoid relying on pluralization guesses.

## Design decisions and conventions

| Concern | Rule |
|---|---|
| Identifier | MongoDB `ObjectId`; API serializes `_id` as string `id` |
| References | Store `ObjectId` references; use `ref` for controlled Mongoose population |
| Money | Integer **paise** in fields ending `Paise`; no floating-point money |
| Currency | INR only for this paise-based MVP; reject other currencies unless a future multi-currency design is approved |
| Business dates | `YYYY-MM-DD` strings in the configured gym timezone; validate real calendar dates, not regex alone |
| Timestamps | BSON/Mongoose `Date` values in UTC; use `timestamps: true` where specified |
| Deletion | No hard-delete for financial, membership, decision, notification, or audit history; deactivate/archive instead |
| Snapshot | Registration and membership retain plan name, duration, and price at the time of sale |
| Status authority | Registration, membership, payment, account, and notification states are separate fields with independent transitions |
| Versioning | Use `schemaVersion` on documents where long-lived records may need migrations; default `1` |

### Mongoose schema conventions

Unless a field says otherwise, schemas use `strict: 'throw'`, `timestamps: true`, and `versionKey: '__v'`. Trim and normalize strings in setters before validation. Add indexes explicitly in schema definitions and ensure them through controlled deployment/migrations rather than unplanned production auto-index builds. Use `Schema.Types.ObjectId` for all references.

`required` means required at persistence time unless the document's conditional rule is stated. `default` is applied by Mongoose when the field is omitted. Database unique indexes—not a pre-insert lookup—are the final authority for uniqueness under concurrent requests.

## Functional requirements

- Every online registration remains pending until approved or rejected by staff/admin.
- Membership is created only on approval; its start date comes from the approved joining date.
- Payment state is independent of registration and membership state.
- Registration approval creates at most one membership; renewals create a new membership and preserve prior memberships.
- Payment and refund events are append-only transaction entries; their history is retained.
- WhatsApp messages are dispatched only when consent is active at send time.
- Administrative decisions and financial corrections are attributable in `AuditLogs`.

## Technical requirements

- Deploy MongoDB as a replica set (Atlas qualifies) to support multi-document transactions.
- Validate all client input in the service/API layer in addition to Mongoose schema validation.
- Use partial unique indexes for optional unique identifiers; do not make optional fields unique with a plain index that also indexes missing/null values.
- Never store passwords, access tokens, card numbers, CVVs, Razorpay secrets, or Meta access tokens in audit or notification documents.
- Use transactions for registration creation, approval, offline collections, and verified payment/webhook state updates when multiple documents must change atomically.
- All status-changing commands must be conditional/idempotent and produce an audit record in the same transaction where practical.

## Collection mapping

| Logical collection | Mongoose model | Physical MongoDB collection | Main purpose |
|---|---|---|---|
| Admins | `Admin` | `admins` | Staff/admin operational profile and account lifecycle |
| Members | `Member` | `members` | Member profile and messaging consent |
| UserAccounts | `UserAccount` | `useraccounts` | Login identity, password hash, role, account status |
| MembershipPlans | `MembershipPlan` | `membershipplans` | Public/admin-configured offerings |
| Memberships | `Membership` | `memberships` | Approved membership periods and renewal chain |
| Registrations | `Registration` | `registrations` | Applicant request and staff decision |
| Payments | `Payment` | `payments` | Amount due, settlement state, and collection/refund ledger |
| Notifications | `Notification` | `notifications` | Consent-aware outbound message queue and delivery record |
| AuditLogs | `AuditLog` | `auditlogs` | Append-only administrative/security/business event history |

Example explicit Mongoose collection configuration:

```js
new mongoose.Schema(definition, { collection: 'membershipplans', timestamps: true });
```

## Shared status definitions

### Registration status

Allowed values are exactly **`pending`**, **`approved`**, and **`rejected`**. Default: `pending`. Only an authorized staff/admin action may transition a pending request to approved or rejected. A decision is final in MVP; correction requires an audited administrative procedure, not direct status editing.

### Membership status

Allowed values are exactly **`upcoming`**, **`active`**, **`expired`**, and **`cancelled`**. Default on creation: `upcoming`. The date-derived states are `upcoming`, `active`, and `expired`; `cancelled` is an explicit terminal administrative action.

### Payment status

Allowed values are exactly **`pending`**, **`partial`**, **`paid`**, **`overdue`**, and **`refunded`**. Default: `pending`. These states describe the net settlement of one payment obligation, not the registration decision or membership lifecycle.

Payment collection attempts may have their own subdocument `state` (`initiated`, `succeeded`, `failed`) and refund attempts `state` (`initiated`, `succeeded`, `failed`). Those are ledger-event states, not additional `Payments.status` values.

## Schemas

### 1. Admins

**Purpose:** Staff profile and authorization lifecycle for users with `admin` or `staff` role. Authentication secrets live only in `UserAccounts`.

**Model/collection:** `Admin` / `admins`.

| Field | Mongoose type | Required | Default | Validation / meaning |
|---|---|---:|---|---|
| `_id` | ObjectId | Yes | generated | Primary key |
| `userAccountId` | ObjectId, ref `UserAccount` | Yes | — | One-to-one login identity |
| `displayName` | String | Yes | — | Trimmed, 2–120 chars |
| `jobTitle` | String | No | `null` | Trimmed, maximum 100 chars |
| `status` | String enum | Yes | `active` | `active`, `disabled` |
| `createdByUserAccountId` | ObjectId, ref `UserAccount` | No | `null` | Admin that provisioned this profile |
| `disabledAt` | Date | No | `null` | Required when status is disabled |
| `schemaVersion` | Number | Yes | `1` | Positive integer |
| `createdAt`, `updatedAt` | Date | Yes | timestamps | UTC |

**Validation:** `userAccountId` must point to a `UserAccount` with role `admin` or `staff`; authorization requires both account and profile status to be active. A `UserAccount` may be linked to only one profile collection, matching its role. Disabled profiles have `disabledAt` set.

**Indexes/uniqueness:** Unique `{ userAccountId: 1 }`; index `{ status: 1, displayName: 1 }`. Do not duplicate email, phone, password hash, or role here; those belong to the referenced account.

**Example document:**

```json
{
  "_id": { "$oid": "665abc1234567890abcdef01" },
  "userAccountId": { "$oid": "665abc1234567890abcdef02" },
  "displayName": "Gym Manager",
  "jobTitle": "Manager",
  "status": "active",
  "createdByUserAccountId": null,
  "disabledAt": null,
  "schemaVersion": 1,
  "createdAt": { "$date": "2026-12-01T10:00:00.000Z" },
  "updatedAt": { "$date": "2026-12-01T10:00:00.000Z" }
}
```

### 2. Members

**Purpose:** Gym member profile, emergency contact, and auditable WhatsApp consent. Login credentials are in `UserAccounts`.

**Model/collection:** `Member` / `members`.

| Field | Mongoose type | Required | Default | Validation / meaning |
|---|---|---:|---|---|
| `_id` | ObjectId | Yes | generated | Primary key |
| `userAccountId` | ObjectId, ref `UserAccount` | Yes | — | One-to-one account; account role must be `member` |
| `memberNumber` | String | Yes | assigned by service | Immutable, normalized, gym-unique identifier |
| `fullName` | String | Yes | — | Trimmed, 2–120 chars |
| `dateOfBirth` | String | No | `null` | Valid `YYYY-MM-DD`; collect only if business needs it |
| `address` | Subdocument | No | `null` | `{ line1, line2?, city, region?, postalCode?, countryCode }`; length bounded |
| `emergencyContact` | Subdocument | No | `null` | `{ name, phoneE164, relationship? }` |
| `whatsappConsent.status` | String enum | Yes | `not_given` | `not_given`, `opted_in`, `opted_out` |
| `whatsappConsent.source` | String enum | No | `null` | `registration_form`, `member_settings`, `admin_recorded`, `provider_opt_out` |
| `whatsappConsent.policyVersion` | String | No | `null` | Policy text/version shown at consent |
| `whatsappConsent.updatedAt` | Date | No | `null` | UTC time of latest consent decision |
| `whatsappConsent.history` | Array of subdocuments | Yes | `[]` | Append-only `{ status, source, policyVersion, changedAt, recordedByUserAccountId? }` |
| `status` | String enum | Yes | `active` | `active`, `inactive`, `archived` |
| `joinedAt` | Date | Yes | `Date.now` | Profile creation time (not membership start) |
| `schemaVersion` | Number | Yes | `1` | Positive integer |
| `createdAt`, `updatedAt` | Date | Yes | timestamps | UTC |

**Validation:** `userAccountId` must point to a `UserAccount` with role `member`; `memberNumber` is immutable after assignment; opt-in requires `source`, `policyVersion`, and `updatedAt`; each history entry records the transition. A registration checkbox must be a separate, optional consent choice.

**Indexes/uniqueness:** Unique `{ userAccountId: 1 }`; unique `{ memberNumber: 1 }`; index `{ status: 1, fullName: 1 }`; index `{ 'whatsappConsent.status': 1 }`. Do not assume phone is globally unique; families may share a number.

**Example document:**

```json
{
  "_id": { "$oid": "665abc1234567890abcdef11" },
  "userAccountId": { "$oid": "665abc1234567890abcdef12" },
  "memberNumber": "SG-000125",
  "fullName": "Asha Sharma",
  "dateOfBirth": null,
  "address": { "line1": "12 Example Road", "city": "Pune", "countryCode": "IN" },
  "emergencyContact": null,
  "whatsappConsent": {
    "status": "opted_in",
    "source": "registration_form",
    "policyVersion": "v1",
    "updatedAt": { "$date": "2026-12-01T10:10:00.000Z" },
    "history": [{
      "status": "opted_in",
      "source": "registration_form",
      "policyVersion": "v1",
      "changedAt": { "$date": "2026-12-01T10:10:00.000Z" },
      "recordedByUserAccountId": null
    }]
  },
  "status": "active",
  "joinedAt": { "$date": "2026-12-01T10:10:00.000Z" },
  "schemaVersion": 1,
  "createdAt": { "$date": "2026-12-01T10:10:00.000Z" },
  "updatedAt": { "$date": "2026-12-01T10:10:00.000Z" }
}
```

### 3. UserAccounts

**Purpose:** Authentication identity and authorization role for a member or staff/admin. This collection is the only source of credentials and account status.

**Model/collection:** `UserAccount` / `useraccounts`.

| Field | Mongoose type | Required | Default | Validation / meaning |
|---|---|---:|---|---|
| `_id` | ObjectId | Yes | generated | Primary key |
| `email` | String | Conditional | `null` | Trimmed, lowercase, valid email; optional for member signup |
| `phoneE164` | String | Conditional | `null` | E.164 format; required by public member signup |
| `passwordHash` | String | Yes | — | bcrypt hash only; never returned or logged |
| `role` | String enum | Yes | — | `admin`, `staff`, `member`; assigned server-side |
| `status` | String enum | Yes | `pending` | `pending`, `active`, `disabled` |
| `emailVerifiedAt` | Date | No | `null` | UTC |
| `phoneVerifiedAt` | Date | No | `null` | UTC |
| `lastLoginAt` | Date | No | `null` | UTC |
| `passwordChangedAt` | Date | Yes | `Date.now` | UTC |
| `authVersion` | Number | Yes | `0` | Increment to invalidate access tokens |
| `refreshSessions` | Array of subdocuments | Yes | `[]` | `{ tokenHash, sessionId, createdAt, expiresAt, revokedAt?, userAgentHash? }`; raw refresh token is never stored |
| `createdByUserAccountId` | ObjectId, ref `UserAccount` | No | `null` | Staff provisioner; null for initial/visitor account |
| `schemaVersion` | Number | Yes | `1` | Positive integer |
| `createdAt`, `updatedAt` | Date | Yes | timestamps | UTC |

**Validation:** normalize email before persistence; validate phone as E.164; enforce a password policy before hashing; never accept `role`, `status`, or `passwordHash` directly from public registration input. Public member signup accepts only `fullName`, a 10-digit `mobileNumber`, and `password`; the service stores the number as `phoneE164` with the India `+91` prefix, and creates the account with `email=null` and WhatsApp consent `not_given`. Staff provisioning may use email. Refresh session expiry must be after creation; revoke by timestamp and rotate token on refresh. Email/phone are unique account login identifiers.

**Indexes/uniqueness:** Unique partial `{ email: 1 }` where email is a string; unique partial `{ phoneE164: 1 }` where phone is a string; index `{ role: 1, status: 1 }`. Do not use a sparse unique index without accounting for null values.

**Example document:**

```json
{
  "_id": { "$oid": "665abc1234567890abcdef12" },
  "email": "asha@example.test",
  "phoneE164": "+919876543210",
  "passwordHash": "$2b$12$exampleHashValueNotAUsableCredential",
  "role": "member",
  "status": "active",
  "emailVerifiedAt": null,
  "phoneVerifiedAt": null,
  "lastLoginAt": null,
  "passwordChangedAt": { "$date": "2026-12-01T10:10:00.000Z" },
  "authVersion": 0,
  "refreshSessions": [],
  "createdByUserAccountId": null,
  "schemaVersion": 1,
  "createdAt": { "$date": "2026-12-01T10:10:00.000Z" },
  "updatedAt": { "$date": "2026-12-01T10:10:00.000Z" }
}
```

### 4. MembershipPlans

**Purpose:** Gym-admin-managed membership offerings shown on the public site and copied into registration/membership snapshots.

**Model/collection:** `MembershipPlan` / `membershipplans`.

| Field | Mongoose type | Required | Default | Validation / meaning |
|---|---|---:|---|---|
| `_id` | ObjectId | Yes | generated | Primary key |
| `name` | String | Yes | — | Trimmed, 2–100 chars |
| `description` | String | No | `''` | Maximum 2,000 chars |
| `durationDays` | Number | Yes | — | Positive safe integer; one calendar day is one membership day |
| `pricePaise` | Number | Yes | — | Integer, `>= 0`, `<= Number.MAX_SAFE_INTEGER`; INR paise |
| `currency` | String enum | Yes | `INR` | MVP permits only `INR` |
| `isPublished` | Boolean | Yes | `false` | Publicly selectable only when true |
| `isArchived` | Boolean | Yes | `false` | Archived plans cannot be newly selected |
| `createdByUserAccountId` | ObjectId, ref `UserAccount` | Yes | — | Admin who created the plan |
| `updatedByUserAccountId` | ObjectId, ref `UserAccount` | Yes | — | Admin who last changed it |
| `schemaVersion` | Number | Yes | `1` | Positive integer |
| `createdAt`, `updatedAt` | Date | Yes | timestamps | UTC |

**Validation:** plan price is non-negative integer paise; duration is positive integer; only admins may create/update/publish. Do not delete referenced plans. Existing registrations and memberships use snapshots, not the current plan values.

**Indexes/uniqueness:** Unique `{ name: 1 }` with case-insensitive collation if plan names must be unique; index `{ isPublished: 1, isArchived: 1, name: 1 }`.

**Example document:**

```json
{
  "_id": { "$oid": "665abc1234567890abcdef21" },
  "name": "Monthly Strength",
  "description": "30-day gym access.",
  "durationDays": 30,
  "pricePaise": 250000,
  "currency": "INR",
  "isPublished": true,
  "isArchived": false,
  "createdByUserAccountId": { "$oid": "665abc1234567890abcdef31" },
  "updatedByUserAccountId": { "$oid": "665abc1234567890abcdef31" },
  "schemaVersion": 1,
  "createdAt": { "$date": "2026-11-01T08:00:00.000Z" },
  "updatedAt": { "$date": "2026-11-01T08:00:00.000Z" }
}
```

### 5. Memberships

**Purpose:** Immutable history of each approved membership period. A renewal is a new document, never an overwrite of the previous term.

**Model/collection:** `Membership` / `memberships`.

| Field | Mongoose type | Required | Default | Validation / meaning |
|---|---|---:|---|---|
| `_id` | ObjectId | Yes | generated | Primary key |
| `memberId` | ObjectId, ref `Member` | Yes | — | Member who owns this period |
| `planId` | ObjectId, ref `MembershipPlan` | Yes | — | Original plan reference; plan may later be archived |
| `registrationId` | ObjectId, ref `Registration` | Yes | — | Approved registration that granted this membership |
| `renewalOfMembershipId` | ObjectId, ref `Membership` | No | `null` | Prior term, for renewal chain |
| `planSnapshot` | Subdocument | Yes | — | `{ planName, durationDays, pricePaise, currency }` copied at approval |
| `startsOn` | String | Yes | — | Valid `YYYY-MM-DD`; copied from approved `Registrations.joiningDate` |
| `endsOn` | String | Yes | calculated | Inclusive end date: `startsOn + durationDays - 1` calendar days in gym timezone |
| `status` | String enum | Yes | `upcoming` | `upcoming`, `active`, `expired`, `cancelled`; service recalculates immediately on creation and caches lifecycle calculation |
| `statusEvaluatedAt` | Date | No | `null` | UTC time status cache was reconciled |
| `cancelledAt` | Date | No | `null` | Required if status is cancelled |
| `cancellationReason` | String | No | `null` | Required for cancellation; trimmed, bounded |
| `createdByUserAccountId` | ObjectId, ref `UserAccount` | Yes | — | Staff/admin approver |
| `schemaVersion` | Number | Yes | `1` | Positive integer |
| `createdAt`, `updatedAt` | Date | Yes | timestamps | UTC |

**Validation:** `endsOn >= startsOn`; `registrationId` is unique; `registration.status` must be approved at creation; `memberId` and `planSnapshot` must match that registration; renewal predecessor must belong to the same member and must not reference the new membership (no cycles). Once created, period dates and plan snapshot are immutable except for a documented audited correction.

**Indexes/uniqueness:** Unique `{ registrationId: 1 }`; index `{ memberId: 1, startsOn: -1 }`; index `{ memberId: 1, status: 1, startsOn: 1 }`; index `{ renewalOfMembershipId: 1 }`; index `{ status: 1, endsOn: 1 }`.

**Example document:**

```json
{
  "_id": { "$oid": "665abc1234567890abcdef41" },
  "memberId": { "$oid": "665abc1234567890abcdef11" },
  "planId": { "$oid": "665abc1234567890abcdef21" },
  "registrationId": { "$oid": "665abc1234567890abcdef51" },
  "renewalOfMembershipId": null,
  "planSnapshot": {
    "planName": "Monthly Strength",
    "durationDays": 30,
    "pricePaise": 250000,
    "currency": "INR"
  },
  "startsOn": "2026-12-10",
  "endsOn": "2027-01-08",
  "status": "upcoming",
  "statusEvaluatedAt": { "$date": "2026-12-02T04:30:00.000Z" },
  "cancelledAt": null,
  "cancellationReason": null,
  "createdByUserAccountId": { "$oid": "665abc1234567890abcdef31" },
  "schemaVersion": 1,
  "createdAt": { "$date": "2026-12-02T04:30:00.000Z" },
  "updatedAt": { "$date": "2026-12-02T04:30:00.000Z" }
}
```

### 6. Registrations

**Purpose:** Application/request submitted for staff approval. A registration is not itself a membership, and its payment preference does not imply payment or approval.

**Model/collection:** `Registration` / `registrations`.

| Field | Mongoose type | Required | Default | Validation / meaning |
|---|---|---:|---|---|
| `_id` | ObjectId | Yes | generated | Primary key |
| `memberId` | ObjectId, ref `Member` | Yes | — | Applicant |
| `planId` | ObjectId, ref `MembershipPlan` | Yes | — | Selected plan |
| `planSnapshot` | Subdocument | Yes | server copied | `{ planName, durationDays, pricePaise, currency }` |
| `joiningDate` | String | Yes | — | Valid `YYYY-MM-DD`; today or later in gym timezone at submission |
| `paymentPreference` | String enum | Yes | — | `online`, `offline` (`offline` means pay at gym) |
| `status` | String enum | Yes | `pending` | Exactly `pending`, `approved`, `rejected` |
| `paymentId` | ObjectId, ref `Payment` | Conditional | `null` | Payment obligation for a non-zero-price plan; zero-price plans have no Payment document |
| `idempotencyKey` | String | Yes | supplied/generated at API boundary | Stable key for safe request retries; 8–128 chars |
| `activeRequestKey` | String | Conditional | `null` | Server-derived uniqueness key for pending/approved requests; clear when rejected |
| `decision.decidedByUserAccountId` | ObjectId, ref `UserAccount` | Conditional | `null` | Required when status is approved/rejected |
| `decision.decidedAt` | Date | Conditional | `null` | Required when decided |
| `decision.reason` | String | Conditional | `null` | Rejection reason required; approval note optional |
| `decision.membershipId` | ObjectId, ref `Membership` | No | `null` | Set only on approval |
| `schemaVersion` | Number | Yes | `1` | Positive integer |
| `createdAt`, `updatedAt` | Date | Yes | timestamps | UTC |

**Validation:** plan must be published/not archived at request time; price/duration are copied from the server-side plan; client cannot set status, plan price, decision, or membership ID. The server validates joining date with the configured gym timezone. On rejection, keep the request and its payment reference. Create a Payment obligation for a positive-price plan; zero-price plans have `paymentId: null`.

**Indexes/uniqueness:**

- Unique `{ idempotencyKey: 1 }`.
- Unique partial `{ activeRequestKey: 1 }` with `partialFilterExpression: { activeRequestKey: { $type: 'string' } }`. Set it to a deterministic key derived from member, plan, and joining date while the request is pending or approved; clear it when rejected. This avoids depending on partial-index `$in` support.
- `{ status: 1, createdAt: 1 }` for staff queue.
- `{ memberId: 1, createdAt: -1 }` for member history.
- `{ planId: 1, joiningDate: 1 }` for plan reporting.

**Example document:**

```json
{
  "_id": { "$oid": "665abc1234567890abcdef51" },
  "memberId": { "$oid": "665abc1234567890abcdef11" },
  "planId": { "$oid": "665abc1234567890abcdef21" },
  "planSnapshot": {
    "planName": "Monthly Strength",
    "durationDays": 30,
    "pricePaise": 250000,
    "currency": "INR"
  },
  "joiningDate": "2026-12-10",
  "paymentPreference": "online",
  "status": "pending",
  "paymentId": { "$oid": "665abc1234567890abcdef61" },
  "idempotencyKey": "registration-asha-20261202-001",
  "activeRequestKey": "665abc1234567890abcdef11:665abc1234567890abcdef21:2026-12-10",
  "decision": {
    "decidedByUserAccountId": null,
    "decidedAt": null,
    "reason": null,
    "membershipId": null
  },
  "schemaVersion": 1,
  "createdAt": { "$date": "2026-12-02T04:30:00.000Z" },
  "updatedAt": { "$date": "2026-12-02T04:30:00.000Z" }
}
```

### 7. Payments

**Purpose:** One payment obligation/ledger for a registration or membership charge, with embedded collection/refund attempts. This design allows offline installments and online retries while retaining one coherent `pending/partial/paid/overdue/refunded` obligation status.

**Model/collection:** `Payment` / `payments`.

| Field | Mongoose type | Required | Default | Validation / meaning |
|---|---|---:|---|---|
| `_id` | ObjectId | Yes | generated | Primary key |
| `memberId` | ObjectId, ref `Member` | Yes | — | Payer/member |
| `registrationId` | ObjectId, ref `Registration` | Conditional | `null` | Set for registration charge |
| `membershipId` | ObjectId, ref `Membership` | Conditional | `null` | Set when linked to granted membership |
| `purpose` | String enum | Yes | — | `registration_fee`, `membership_fee`, `renewal_fee`, `other` |
| `channel` | String enum | Yes | — | `online`, `offline` |
| `amountDuePaise` | Number | Yes | — | Integer `> 0`, fixed amount due |
| `amountCollectedPaise` | Number | Yes | `0` | Derived sum of succeeded collection transactions |
| `amountRefundedPaise` | Number | Yes | `0` | Derived sum of succeeded refund transactions |
| `currency` | String enum | Yes | `INR` | Only INR for paise MVP |
| `dueOn` | String | No | `null` | Valid `YYYY-MM-DD`; required by policy to calculate overdue |
| `status` | String enum | Yes | `pending` | Exactly `pending`, `partial`, `paid`, `overdue`, `refunded`; derived from ledger and due date |
| `isClosed` | Boolean | Yes | `false` | Whether further collection is prohibited (e.g. rejected registration) |
| `closedAt` | Date | No | `null` | Set when closed |
| `closureReason` | String | No | `null` | Required when closed |
| `providerOrderIds` | Array of Strings | Yes | `[]` | Razorpay order IDs; no secrets |
| `providerPaymentIds` | Array of Strings | Yes | `[]` | Razorpay payment IDs, deduplicated by service |
| `transactions` | Array of subdocuments | Yes | `[]` | Append-only collection/refund events (definition below) |
| `createdByUserAccountId` | ObjectId, ref `UserAccount` | No | `null` | Staff for offline obligation/collection |
| `schemaVersion` | Number | Yes | `1` | Positive integer |
| `createdAt`, `updatedAt` | Date | Yes | timestamps | UTC |

Payment transaction subdocument:

| Field | Mongoose type | Required | Default | Validation / meaning |
|---|---|---:|---|---|
| `_id` | ObjectId | Yes | generated | Ledger event ID |
| `kind` | String enum | Yes | — | `collection`, `refund` |
| `state` | String enum | Yes | `initiated` | `initiated`, `succeeded`, `failed` |
| `amountPaise` | Number | Yes | — | Positive safe integer |
| `method` | String enum | Yes | — | `razorpay`, `cash`, `card`, `bank_transfer`, `other` |
| `provider` | String enum | Yes | `manual` | `razorpay`, `manual` |
| `providerOrderId` | String | No | `null` | Razorpay order reference |
| `providerPaymentId` | String | No | `null` | Razorpay payment reference |
| `providerRefundId` | String | No | `null` | Razorpay refund reference |
| `providerEventIds` | Array of Strings | Yes | `[]` | Idempotency/deduplication references |
| `idempotencyKey` | String | Yes | — | API attempt key, 8–128 printable characters; unique within this Payment document |
| `receiptNumber` | String | No | `null` | Staff receipt/reference for offline collection |
| `reason` | String | Refund only | `null` | Bounded refund reason, maximum 1000 characters |
| `recordedByUserAccountId` | ObjectId, ref `UserAccount` | Conditional | `null` | Required for manual transactions |
| `occurredAt` | Date | Yes | `Date.now` | UTC provider/recorded event time |
| `failureCode` | String | No | `null` | Sanitized provider/internal code, no secrets |

**Validation and consistency:**

- Exactly one of `registrationId` and `membershipId` is required when the charge is created; a registration payment may later acquire its approved `membershipId` while preserving `registrationId`.
- For a registration charge, initialize `Payment.channel` from `Registration.paymentPreference` (`online` or `offline`) and keep it immutable; record the actual offline instrument on each transaction's `method`.
- `amountCollectedPaise` and `amountRefundedPaise` are service-derived, not client writable. Successful collection/refund ledger entries are the source of truth.
- `amountRefundedPaise <= amountCollectedPaise`; collection/refund transaction amount is a positive integer.
- Offline collections require an authenticated staff/admin actor and receipt/reference or documented reason.
- Each API-created transaction attempt stores its `Idempotency-Key`; the service checks key reuse and request details within the Payment document in a transaction. The key is not a unique multikey index.
- Only verified provider webhook/reconciliation or authorized staff can mark a transaction successful.
- Keep each failed/retried attempt as a separate ledger entry; do not overwrite prior provider outcomes.
- A rejected registration with no collection closes the obligation (`isClosed=true`) while retaining its current settlement status. A captured amount requires a refund transaction; do not mark it refunded until refund success is verified.

**Indexes/uniqueness:** Unique partial `{ registrationId: 1 }` when `registrationId` is an ObjectId (one obligation per registration); unique partial `{ membershipId: 1, purpose: 1 }` where membershipId is an ObjectId (one obligation per membership/purpose); `{ memberId: 1, createdAt: -1 }`; `{ status: 1, dueOn: 1 }`; `{ 'transactions.providerPaymentId': 1 }` non-unique lookup index. Deduplicate provider event IDs using conditional atomic `$addToSet`/transaction logic; do not assume a multikey unique index prevents duplicate values inside one document.

**Example document:**

```json
{
  "_id": { "$oid": "665abc1234567890abcdef61" },
  "memberId": { "$oid": "665abc1234567890abcdef11" },
  "registrationId": { "$oid": "665abc1234567890abcdef51" },
  "membershipId": null,
  "purpose": "registration_fee",
  "channel": "online",
  "amountDuePaise": 250000,
  "amountCollectedPaise": 100000,
  "amountRefundedPaise": 0,
  "currency": "INR",
  "dueOn": null,
  "status": "partial",
  "isClosed": false,
  "closedAt": null,
  "closureReason": null,
  "providerOrderIds": ["order_example"],
  "providerPaymentIds": ["pay_example"],
  "transactions": [{
    "_id": { "$oid": "665abc1234567890abcdef62" },
    "kind": "collection",
    "state": "succeeded",
    "amountPaise": 100000,
    "method": "razorpay",
    "provider": "razorpay",
    "providerOrderId": "order_example",
    "providerPaymentId": "pay_example",
    "providerEventIds": ["evt_example"],
    "idempotencyKey": "order-asha-20261202-001",
    "receiptNumber": null,
    "reason": null,
    "recordedByUserAccountId": null,
    "occurredAt": { "$date": "2026-12-02T04:35:00.000Z" },
    "failureCode": null
  }],
  "createdByUserAccountId": null,
  "schemaVersion": 1,
  "createdAt": { "$date": "2026-12-02T04:30:00.000Z" },
  "updatedAt": { "$date": "2026-12-02T04:35:00.000Z" }
}
```

### 8. Notifications

**Purpose:** Durable WhatsApp notification queue and delivery log; also records messages skipped because consent was absent/revoked.

**Model/collection:** `Notification` / `notifications`.

| Field | Mongoose type | Required | Default | Validation / meaning |
|---|---|---:|---|---|
| `_id` | ObjectId | Yes | generated | Primary key |
| `memberId` | ObjectId, ref `Member` | Yes | — | Recipient |
| `userAccountId` | ObjectId, ref `UserAccount` | Yes | — | Account associated with recipient |
| `eventType` | String enum | Yes | — | `registration_received`, `registration_approved`, `registration_rejected`, `membership_start_reminder`, `payment_receipt`, `payment_reminder`, `other` |
| `channel` | String enum | Yes | `whatsapp` | `whatsapp` in MVP |
| `templateName` | String | Conditional | `null` | Required when dispatching WhatsApp template |
| `templateLanguage` | String | Conditional | `null` | Required when templateName is set |
| `status` | String enum | Yes | `queued` | `queued`, `skipped_no_consent`, `sending`, `sent`, `delivered`, `read`, `failed` |
| `consentSnapshot` | Subdocument | Yes | captured at enqueue | `{ status, source, policyVersion, checkedAt }`; re-check current consent at dispatch |
| `idempotencyKey` | String | Yes | generated by service | Stable per business event/template/recipient |
| `relatedRegistrationId` | ObjectId, ref `Registration` | No | `null` | Related event |
| `relatedMembershipId` | ObjectId, ref `Membership` | No | `null` | Related event |
| `relatedPaymentId` | ObjectId, ref `Payment` | No | `null` | Related event |
| `providerMessageId` | String | No | `null` | Meta message ID |
| `attemptCount` | Number | Yes | `0` | Non-negative integer |
| `nextAttemptAt` | Date | No | `null` | Retry scheduling |
| `lastAttemptAt` | Date | No | `null` | UTC |
| `sentAt` | Date | No | `null` | UTC |
| `deliveredAt` | Date | No | `null` | UTC |
| `failureCode` | String | No | `null` | Sanitized error; never store access token/raw secret |
| `createdAt`, `updatedAt` | Date | Yes | timestamps | UTC |

**Validation:** dispatcher rechecks `Members.whatsappConsent.status === 'opted_in'` immediately before send; otherwise set `skipped_no_consent`. Opt-out takes effect for queued messages. Use approved Meta templates and bounded retries for transient errors; do not retry permanent policy/recipient errors indefinitely.

**Indexes/uniqueness:** Unique `{ idempotencyKey: 1 }`; `{ status: 1, nextAttemptAt: 1 }` for queue workers; `{ memberId: 1, createdAt: -1 }`; unique partial `{ providerMessageId: 1 }` with `partialFilterExpression: { providerMessageId: { $type: 'string' } }`. Do not TTL-delete notification/audit evidence without an approved retention policy.

**Example document:**

```json
{
  "_id": { "$oid": "665abc1234567890abcdef71" },
  "memberId": { "$oid": "665abc1234567890abcdef11" },
  "userAccountId": { "$oid": "665abc1234567890abcdef12" },
  "eventType": "registration_received",
  "channel": "whatsapp",
  "templateName": "registration_received_v1",
  "templateLanguage": "en",
  "status": "queued",
  "consentSnapshot": {
    "status": "opted_in",
    "source": "registration_form",
    "policyVersion": "v1",
    "checkedAt": { "$date": "2026-12-02T04:30:00.000Z" }
  },
  "idempotencyKey": "registration:665abc1234567890abcdef51:received",
  "relatedRegistrationId": { "$oid": "665abc1234567890abcdef51" },
  "relatedMembershipId": null,
  "relatedPaymentId": null,
  "providerMessageId": null,
  "attemptCount": 0,
  "nextAttemptAt": null,
  "lastAttemptAt": null,
  "sentAt": null,
  "deliveredAt": null,
  "failureCode": null,
  "createdAt": { "$date": "2026-12-02T04:30:00.000Z" },
  "updatedAt": { "$date": "2026-12-02T04:30:00.000Z" }
}
```

### 9. AuditLogs

**Purpose:** Append-only record of consequential staff, authentication, payment, membership, and consent actions.

**Model/collection:** `AuditLog` / `auditlogs`.

| Field | Mongoose type | Required | Default | Validation / meaning |
|---|---|---:|---|---|
| `_id` | ObjectId | Yes | generated | Primary key |
| `actorUserAccountId` | ObjectId, ref `UserAccount` | Conditional | `null` | Human actor; null only for system/provider events |
| `actorType` | String enum | Yes | — | `admin`, `staff`, `member`, `system`, `provider` |
| `action` | String | Yes | — | Stable action key, e.g. `registration.approved`, `payment.offline_recorded` |
| `entityType` | String enum | Yes | — | `Admin`, `Member`, `UserAccount`, `MembershipPlan`, `Membership`, `Registration`, `Payment`, `Notification` |
| `entityId` | ObjectId | Yes | — | ID in the collection named by entityType; polymorphic reference, not Mongoose `ref` |
| `requestId` | String | No | `null` | Correlation ID |
| `changes` | Array of subdocuments | Yes | `[]` | `{ field, before?, after? }`; allowlisted non-secret fields only |
| `metadata` | Mixed / bounded object | Yes | `{}` | Safe event-specific metadata; prohibit credentials, tokens, full provider payloads |
| `sourceIpHash` | String | No | `null` | Optional keyed hash, not raw IP, subject to privacy policy |
| `createdAt` | Date | Yes | `Date.now` | UTC immutable event time; no `updatedAt` |
| `schemaVersion` | Number | Yes | `1` | Positive integer |

**Validation:** disallow application update/delete operations; actor type and actor ID must be consistent; metadata is size-limited and redacted. A database role should restrict update/delete on this collection where operationally feasible. Configure this model with `timestamps: { createdAt: true, updatedAt: false }`.

**Indexes/uniqueness:** `{ entityType: 1, entityId: 1, createdAt: -1 }`; `{ actorUserAccountId: 1, createdAt: -1 }`; `{ action: 1, createdAt: -1 }`. No unique constraint beyond MongoDB `_id`. Do not apply a TTL index by default. Deduplicate action events through the business transaction/idempotency mechanism, not a compound sparse index on fields present in every audit document.

**Example document:**

```json
{
  "_id": { "$oid": "665abc1234567890abcdef81" },
  "actorUserAccountId": { "$oid": "665abc1234567890abcdef31" },
  "actorType": "admin",
  "action": "registration.approved",
  "entityType": "Registration",
  "entityId": { "$oid": "665abc1234567890abcdef51" },
  "requestId": "req_example_01",
  "changes": [
    { "field": "status", "before": "pending", "after": "approved" },
    { "field": "decision.membershipId", "before": null, "after": "665abc1234567890abcdef41" }
  ],
  "metadata": { "joiningDate": "2026-12-10" },
  "sourceIpHash": null,
  "createdAt": { "$date": "2026-12-02T04:40:00.000Z" },
  "schemaVersion": 1
}
```

## Relationships and ObjectId references

```mermaid
erDiagram
  USERACCOUNT ||--o| ADMIN : authenticates
  USERACCOUNT ||--o| MEMBER : authenticates
  MEMBER ||--o{ REGISTRATION : submits
  MEMBERSHIPPLAN ||--o{ REGISTRATION : selected_for
  REGISTRATION ||--o| MEMBERSHIP : approved_as
  MEMBER ||--o{ MEMBERSHIP : owns
  MEMBERSHIP }o--o| MEMBERSHIP : renewed_from
  REGISTRATION ||--o| PAYMENT : may_charge
  MEMBERSHIP ||--o{ PAYMENT : may_charge
  MEMBER ||--o{ PAYMENT : pays
  MEMBER ||--o{ NOTIFICATION : receives
  USERACCOUNT ||--o{ AUDITLOG : acts
```

`ObjectId` references are stored as IDs and do not enforce foreign keys automatically. The application validates that referenced documents exist and belong together. Populate only the fields needed for a response; never populate `UserAccount.passwordHash` or `refreshSessions`.

| Relationship | Cardinality / rule |
|---|---|
| UserAccount → Admin | Zero or one admin profile; unique `Admins.userAccountId` |
| UserAccount → Member | Zero or one member profile; unique `Members.userAccountId` |
| Member → Registrations | One-to-many; a member may submit multiple distinct requests over time |
| MembershipPlan → Registrations/Memberships | One-to-many; old plan is retained or archived, and snapshots preserve sold terms |
| Registration → Membership | Zero-to-one; only an approved registration can have a membership |
| Member → Memberships | One-to-many; each term is an independent historical document |
| Membership → renewal | Zero-to-many next terms conceptually; each new term points back to its immediate predecessor |
| Member → Payments | One-to-many payment obligations; each obligation contains one-to-many collection/refund ledger events |
| Member → Notifications | One-to-many message attempts/status records |
| UserAccount → AuditLogs | One-to-many actor events; provider/system events may have no user account |

## Membership renewal history

Never edit a prior membership's dates to renew. Create a new Registration, approve it, and create a new Membership with its own `registrationId`, plan snapshot, dates, and status. Set `renewalOfMembershipId` to the prior membership when it is a renewal. This creates a navigable chain while keeping each term independently queryable and auditable. The new joining date follows the same selection/approval rule as any registration; whether overlapping terms are allowed is a gym policy that must be confirmed.

## Registration approval and MongoDB transactions

Use a transaction on a replica set for approval:

1. Start a Mongoose session and transaction.
2. Conditionally update the registration where `_id` matches and `status: 'pending'`; set `status: 'approved'` and decision actor/time.
3. If no document matched, return the existing decision or a conflict; do not create a membership.
4. Create a Membership using `joiningDate`, plan snapshot, and approver identity.
5. Set `Registration.decision.membershipId`; enforce unique `Membership.registrationId`.
6. Insert `AuditLog` and a queued Notification/outbox entry within the transaction.
7. Commit; dispatch notifications asynchronously after commit and re-check consent.

Rejection follows the same conditional state update and audit pattern but creates no membership. If a Payment contains settled funds, it requires a verified refund flow; rejecting the request does not delete or silently rewrite financial records.

Registration creation also benefits from a transaction when it creates a `UserAccount`, `Member`, `Registration`, and initial `Payment` obligation together. Unique-index errors must be mapped into an understandable duplicate-registration response. Transactions do not replace unique indexes or idempotency keys.

## Payment history and online/offline collection

`Payments` represents the amount owed; its append-only `transactions` array records each Razorpay capture, offline cash/card/bank collection, failed attempt, and refund. Online orders are created by the backend from `amountDuePaise`; a valid signed provider event is required before a transaction becomes `succeeded`. Offline transactions require staff identity, method, amount, and receipt/reference. Provider callbacks and staff retries must be idempotent.

Keep the registration's selected `paymentPreference` (`online`/`offline`) separate from the actual transaction method: a staff-entered offline collection may use cash, card, bank transfer, or another approved method. Preserve payment history across membership renewal; each new term has a new payment obligation.

## Membership status calculation

Use the configured gym timezone to obtain `today` as a `YYYY-MM-DD` calendar date. For a non-cancelled membership:

```text
if today < startsOn:       upcoming
else if today <= endsOn:   active
else:                      expired
```

`endsOn` is inclusive. Compute it as `startsOn + planSnapshot.durationDays - 1 calendar days`, not elapsed 24-hour intervals. A membership cannot be active before `startsOn`, even if paid. `cancelled` overrides the date calculation and requires `cancelledAt` and a reason. `status` is a cached value: calculate it on reads or reconcile it in an idempotent scheduled job; do not trust a stale cached value for authorization or access decisions.

## Payment status calculation

Let:

```text
collected = sum(amountPaise where kind=collection and state=succeeded)
refunded  = sum(amountPaise where kind=refund and state=succeeded)
netPaid   = max(0, collected - refunded)
balance   = max(0, amountDuePaise - netPaid)
```

Recompute and persist the cached `Payments.status` after every verified ledger event:

1. `refunded` when at least one successful refund exists and `netPaid === 0`.
2. `paid` when `netPaid >= amountDuePaise`.
3. `partial` when `0 < netPaid < amountDuePaise`.
4. `overdue` when `netPaid === 0`, a configured `dueOn` exists, and gym-local `today > dueOn`.
5. `pending` otherwise.

If a partially settled obligation passes its due date, keep status `partial` and expose its overdue balance separately; this preserves the required enum while avoiding loss of partial-settlement information. A partial refund that leaves funds retained results in `partial` unless the balance is zero or fully paid under the formula. `dueOn` and any grace period must come from an owner-approved policy; without `dueOn`, a payment does not become overdue automatically. `isClosed` prevents further collection for a rejected/cancelled obligation without inventing a sixth status.

## Duplicate registration prevention

Use three layers:

1. Require an API idempotency key for `POST /registrations`; the unique `Registrations.idempotencyKey` makes network retries safe.
2. Maintain a server-derived `activeRequestKey` from `{ memberId, planId, joiningDate }` for `pending` and `approved` registrations, with a unique partial index on string keys. Clear the key upon rejection. The same member may not have two live/effective requests for the identical plan and date.
3. Enforce unique `{ Membership.registrationId: 1 }` so concurrent approvals cannot create multiple memberships.

Map MongoDB duplicate-key errors to `409 CONFLICT` or the repository's standard validation response. A rejected registration may be resubmitted with a new idempotency key after its active request key is cleared. Do not rely on a “check then insert” query alone; concurrent requests can both pass it.

## Index deployment checklist

- Create unique indexes only after normalizing/deduplicating existing data.
- Confirm partial-index filter syntax against the deployed MongoDB version.
- Use `explain()` with staff queue, member history, overdue-payment, and notification queue queries.
- Keep indexes minimal enough for write volume; index every foreign key used for high-volume lookup.
- Disable uncontrolled production auto-index builds and ship index changes as reviewed migrations.
- Back up before destructive schema/index migrations; never remove financial/history records to make an index build pass.

## Workflow examples

### Future-start registration

A 30-day plan costing `250000` paise is requested for `2026-12-10`. Registration is `pending`; its Payment may independently be `pending` or `paid`. If approved before `2026-12-10`, Membership dates are `2026-12-10` through `2027-01-08` inclusive and status is `upcoming`. On the gym-local start date it becomes `active`.

### Renewal

An expired membership remains unchanged. A new approved registration creates a second Membership with a new `registrationId` and `renewalOfMembershipId` set to the old term. Member history now contains both periods; the new Payment obligation is independent.

### Offline payment

Staff records an offline `collection` transaction for `100000` paise against a `250000` paise obligation. The Payment becomes `partial`; the successful transaction records method, actor, time, and receipt. Later collections can settle it to `paid`.

### Rejected request with captured payment

Staff rejects the pending Registration. Its Membership is not created. The Payment remains in history, is closed to new collection, and a refund ledger event is added. Only verified refund completion can make its Payment status `refunded`.

## Dependencies

Registration rules are detailed in [Registration Workflow](REGISTRATION-WORKFLOW.md); REST contracts in [API Documentation](API-DOCUMENTATION.md); provider semantics in [Payment Integration](PAYMENT-INTEGRATION.md); roles in [Authentication & Authorization](AUTHENTICATION-AUTHORIZATION.md); consent and delivery in [WhatsApp Automation](WHATSAPP-AUTOMATION.md).

## Implementation considerations

- Confirm gym timezone, due-date/grace policy, cancellation/refund policy, retention policy, member number generation, and whether phone may be shared before production.
- Date-only strings need a shared parser/calculator; never parse them as browser-local timestamps.
- Mongoose `unique: true` declares an index, not a validator. Handle duplicate-key error code `11000`.
- Use `runValidators: true` for update operations where applicable, but still enforce transition invariants in service methods.
- Use `Decimal128` nowhere for these INR amounts; integer paise are the canonical representation.
- Keep audit data allowlisted and redact PII/secrets. Access to membership/payment data must be scoped by authenticated member or staff role.
- Test transaction rollback, duplicate concurrent requests, repeated webhooks, and status boundaries with a controlled clock.

## Acceptance criteria

- All nine collections have a Mongoose model name, exact physical collection, fields, types, defaults, validation, references, indexes, unique constraints, and realistic sample documents.
- Registration, membership, and payment use only their specified status enums.
- Money is represented only as integer paise for this INR MVP.
- Renewal, payment, and audit history are retained rather than overwritten.
- Duplicate registrations and duplicate approvals are prevented under concurrency.
- Approval and payment workflows have transaction/idempotency behavior defined.
- Membership and payment calculations use documented date and ledger rules.
