# Authentication & Authorization

## Purpose

Specify secure identity, session, role, and record-ownership behavior.

## Scope

MVP member signup collects only full name, a 10-digit mobile number, and password; the mobile number is the member's login identifier. The backend stores it as E.164 with the India `+91` prefix. Members can enter their 10-digit number at login; staff may have email or phone login identifiers. Phone ownership verification and password recovery are not implemented; no OTP provider is assumed.

## Functional requirements

- Members can register and sign in; staff accounts are provisioned by an admin.
- Users can log out and refresh sessions; disabled accounts cannot establish new sessions.
- Members can read/update only allowed fields on their own profile and view their own memberships/payments.
- Staff can perform operational tasks; admin-only configuration and staff provisioning are restricted.
- Password reset/account verification is required before production if policy demands it; do not claim a flow exists until implemented.

## Technical requirements

| Control | Requirement |
|---|---|
| Password storage | bcrypt with a work factor meeting current platform guidance; never reversible/encrypted plaintext |
| Access JWT | Short-lived (initial proposal: 10–15 minutes); signed using a strong secret/key; include `sub`, `role`, `iat`, `exp`, `jti` |
| Refresh session | Rotating refresh token in Secure, HttpOnly, SameSite cookie; store hashed token/session identifier server-side for revocation |
| Browser access token | Keep in memory; do not persist in localStorage/sessionStorage |
| CSRF | Protect cookie-authenticated refresh/logout paths using CSRF token and strict Origin checking |
| Transport | HTTPS outside local development; secrets from runtime secret stores |
| Rate limits | Apply to login, registration, and password recovery; avoid revealing whether an account exists |

## Role matrix

| Capability | Public | Member | Staff | Admin |
|---|---:|---:|---:|---:|
| Read published plans | Yes | Yes | Yes | Yes |
| Submit own registration | Yes/registered | Yes | No special access | No special access |
| Read own records | No | Yes | Yes | Yes |
| Review registrations | No | No | Yes | Yes |
| Record in-person payments | No | No | Yes | Yes |
| Manage plans/staff | No | No | No | Yes |
| Read reports | No | No | Yes | Yes |

## Workflow

Login verifies normalized identifier and password hash, checks `accountStatus`, creates a server-tracked refresh session, and returns a short-lived access JWT. Refresh rotates the session credential and invalidates the prior token. Logout revokes the session and clears cookies. API middleware verifies signature/expiry, then route-level policy checks role and object ownership.

## Examples

`GET /api/v1/member/payments` derives user ID from verified token; it does not accept a client-selected `userId`. `GET /api/v1/admin/members/:id` requires staff/admin. UI route guards are usability only and never replace these checks.

## Dependencies

Authentication defines the `UserAccounts` collection in [05-DATABASE-DESIGN.md](05-DATABASE-DESIGN.md) and access policies for [API Documentation](API-DOCUMENTATION.md).

## Implementation considerations

Rotate signing secrets with a documented key strategy. Avoid embedding roles with long token lifetimes; consider account/session checks for sensitive actions. Staff role elevation, password recovery, email verification, and MFA need explicit policy. Do not place personal data in JWT claims. Log auth outcomes without credentials.

## Acceptance criteria

- Passwords are hashed; tokens are validated and revocable through refresh-session rotation.
- Server rejects unauthorized roles and cross-member resource access.
- Logout/disablement prevents refresh.
- Login and refresh protections, cookie flags, CORS, and CSRF controls are tested.
