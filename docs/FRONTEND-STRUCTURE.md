# Frontend Structure

## Purpose

Define a maintainable React/Vite application layout for the public website, member portal, and admin dashboard.

## Scope

Browser-side organization, routing, API access, and state conventions. Server validation and authorization remain authoritative.

## Proposed folder structure

```text
frontend/
  src/
    app/                 # App bootstrap, router, providers
    api/                 # Axios instance, endpoint clients, DTO types
    components/
      common/             # Buttons, inputs, tables, dialogs, loading/error states
      layout/             # Public, member, and admin shells/navigation
    features/
      public/             # Landing, plan catalog, registration
      auth/               # Login, session context, protected routes
      member/              # Profile, memberships, payments, consent
      admin/
        dashboard/
        registrations/
        members/
        payments/
        plans/
        reports/
    hooks/
    styles/
    utils/                 # Date/formatting helpers; no business authority
    main.jsx
```

Use `.tsx` only if TypeScript is selected at implementation time; this documentation does not silently add it to the requested JavaScript stack.

## Functional requirements

- Public routes work without login.
- Member and admin route groups have separate layouts and navigation.
- Protected-route UX handles loading, unauthenticated, and forbidden states; backend repeats authorization.
- Registration forms show server field errors and retain safe non-secret form data after recoverable failure.
- Lists are paginated and provide empty, loading, error, and retry states.

## Technical requirements

- Central Axios client sets API base URL, JSON headers, request IDs where supported, and response normalization.
- Access token should be held in memory; refresh credential uses Secure, HttpOnly cookie as described in [Authentication & Authorization](AUTHENTICATION-AUTHORIZATION.md).
- Keep server-owned records in feature-level query state; Context is for auth/session and small app-wide state, not as a global database cache.
- Use React Router nested routes and role-aware route guards.
- Use Recharts only for summaries that have meaningful accessible text/table alternatives.

## Route map

| Route | Audience | Screen |
|---|---|---|
| `/` | Public | Gym landing page |
| `/plans` | Public | Published membership plans |
| `/register` | Public | Account signup: full name, mobile number, and password only |
| `/login` | Public | Sign-in |
| `/member` | Member | Portal overview |
| `/member/apply` | Member | Membership application: plan, joining date, payment preference, and optional consent |
| `/member/memberships` | Member | Membership history/details |
| `/member/payments` | Member | Payment history |
| `/member/settings` | Member | Profile and WhatsApp consent |
| `/admin` | Staff/admin | Dashboard |
| `/admin/registrations` | Staff/admin | Pending and historical requests |
| `/admin/members` | Staff/admin | Member directory |
| `/admin/payments` | Staff/admin | Payment records and manual collection |
| `/admin/plans` | Admin | Plan management |
| `/admin/reports` | Staff/admin | Reports |

## Workflows and examples

On startup, the app refreshes the session before rendering protected content. Public signup submits only `fullName`, `phoneE164`, and `password` to `/auth/register`; it creates no membership request. An authenticated member can separately open `/member/apply`, select a published plan/date/payment choice, and submit to `/registrations`. The UI never assumes that payment success means membership approval.

## Dependencies

API endpoints and DTOs are defined in [API Documentation](API-DOCUMENTATION.md). Visual components follow [UI/UX Guidelines](UI-UX-GUIDELINES.md); access policy follows [Authentication & Authorization](AUTHENTICATION-AUTHORIZATION.md).

## Implementation considerations

Avoid putting secrets or PII in local storage, URLs, analytics, or console logs. Format dates using the server-provided gym timezone. Provide route-level error boundaries and preserve keyboard focus when dialogs open/close. Keep public catalog fetches cacheable only while respecting plan publication changes.

## Acceptance criteria

- Routes are grouped by audience and have clear access behavior.
- Every form/list has loading, validation, empty, success, and recoverable error states as applicable.
- Frontend types/contracts align with the API, and payment/membership status remain separate in the UI.
