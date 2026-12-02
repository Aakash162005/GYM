# UI/UX Guidelines

## Purpose

Establish usable, accessible, and consistent interaction patterns for all SmartGym interfaces.

## Scope

Visual and interaction guidance for desktop and mobile web. Brand colors, logo, photography rights, and exact typography are to be supplied/approved by the gym owner.

## Functional requirements

- Public visitors can understand plans, registration steps, payment choices, and approval timing.
- Members can quickly distinguish upcoming, active, expired, and cancelled memberships from payment states.
- Staff can review requests and make decisions with clear consequences and confirmation.
- WhatsApp opt-in is explicit, optional where appropriate, and not bundled ambiguously with general terms.

## Technical requirements

- Mobile-first responsive layouts; test narrow phones through large desktop.
- Semantic HTML, visible keyboard focus, accessible labels, logical headings, keyboard-operable controls, and contrast meeting WCAG 2.1 AA targets.
- Use textual labels in addition to color for statuses.
- Provide skeleton/progress indicators only when they improve perceived loading; always provide error and retry paths.
- Use confirmation dialogs for irreversible/high-impact actions; dialogs must trap focus and restore it.

## Design and content rules

| Pattern | Guidance |
|---|---|
| Navigation | Distinct public, member, and staff navigation; current location is visible |
| Forms | Label each field, state required/optional, use inline errors, preserve values after validation failure |
| Dates | Display gym-local calendar dates consistently; prevent past joining date in UI and validate again on server |
| Money | Display currency and amount clearly; never use client-calculated amount as payment authority |
| Status | Show registration, payment, and membership statuses in separate fields/columns |
| Tables | Provide search/filter, pagination, responsive alternatives, and row actions with accessible names |
| Charts | Add title, units, date range, and equivalent summary/table |
| Destructive actions | Explain the effect, require confirmation and reason where policy calls for one |

## Workflows and examples

### Registration page

1. Show plan duration and price before selection.
2. Ask for joining date and constrain date picker minimum to gym-local today.
3. Offer online payment or pay at gym with plain-language explanation.
4. Ask optional WhatsApp consent in a separate, unambiguous control.
5. Confirm that registration is pending staff approval and explain next steps.

### Staff approval

Show applicant, selected plan snapshot, desired joining date, and payment state together. Approve/reject controls require role permission and prevent accidental double submission; rejection captures an explanation. A captured payment warning must lead to the refund workflow, not an unexplained destructive action.

## Dependencies

Screen behavior derives from [Product Requirements](PRODUCT-REQUIREMENTS.md), route boundaries from [Frontend Structure](FRONTEND-STRUCTURE.md), and lifecycle definitions from [Registration Workflow](REGISTRATION-WORKFLOW.md).

## Implementation considerations

Use a small design-token set and reusable form/table/status components. Do not rely on color, hover, or icon alone. Include copy and layouts for empty/error/slow-network states. Get brand assets and privacy/legal copy approved rather than inventing claims.

## Acceptance criteria

- Critical registration, login, approval, and payment-recording flows are usable by keyboard.
- Statuses are labeled textually and do not conflate distinct lifecycle concepts.
- Mobile layouts avoid horizontal overflow for core tasks.
- Form errors are associated with fields and announced accessibly.
