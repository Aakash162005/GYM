# Member Portal

## Purpose

Specify self-service capabilities for authenticated members.

## Scope

Account overview, membership status/history, payment history, basic profile, and WhatsApp consent preferences. Membership purchasing/renewal is represented as a new registration/payment flow unless a later renewal-specific policy is approved.

## Functional requirements

- Display current/upcoming/past memberships with start/end dates and plan snapshot.
- Show registration approval state separately from payment status.
- Display the member's payment history, amount, date, method, and receipt/reference where available.
- Allow the member to view/update only permitted own profile fields.
- Allow opt-in or opt-out of WhatsApp notifications with timestamped consent history.
- Provide clear pending-approval, upcoming-start, unpaid, failed-attempt, and expired states.

## Technical requirements

Use `/api/v1/auth/me`, `/api/v1/member/memberships`, `/api/v1/member/payments`, and consent endpoint. The API derives member identity from the token; no user ID is trusted from browser query/body. Paginate history and avoid leaking internal provider payloads.

## Workflow

After sign-in, client loads profile and summary. Membership view presents lifecycle state derived by server using gym-local date. Payment view presents transaction state independently. If a member wants a new term, the UI starts a new registration with plan and joining date; existing history remains unchanged.

## Examples

An approved membership beginning in the future displays “Upcoming — starts Dec 10” even when its associated payment is `paid`. A `pending` request with a captured payment still displays as awaiting approval and does not imply an active membership.

## Dependencies

Depends on authentication ownership checks, the membership/payment DTOs, consent history, and public plan catalog. Refer to [Authentication & Authorization](AUTHENTICATION-AUTHORIZATION.md) and [Database Design](DATABASE-DESIGN.md).

## Implementation considerations

Use accessible status labels and clear, localized dates/currency. Never render internal audit notes or other members' details. Define profile fields that members may change; changes to phone/email may need verification. Design error handling for expired sessions and provider delays.

## Acceptance criteria

- Member API responses contain only the authenticated member's records.
- Membership history and payment history remain independently visible.
- Upcoming memberships are not presented as active before their start.
- Consent changes are explicit, persistent, and reflected in dispatch behavior.
