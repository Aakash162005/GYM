# Admin Dashboard

## Purpose

Describe staff and administrator workflows for day-to-day operations.

## Scope

Operational dashboard for one gym: registration decisions, member lookup, payment recording, plan administration, and basic reporting. Only admins manage plans and staff; staff roles are not assumed to be customizable in MVP.

## Functional requirements

- Summarize pending registrations, active/upcoming memberships, and payment totals for a selected period.
- Filter/search/paginate registrations, members, and payments.
- Show request details including plan snapshot, joining date, payment method/status, and applicant contact data.
- Approve/reject pending requests with actor/time/reason audit.
- Record in-person payment with method, amount, receipt/reference, and operator.
- Manage plans without deleting plans referenced by history.
- Export/report access must be role-gated and date-bounded.

## Technical requirements

Use staff-only endpoints from [API Documentation](API-DOCUMENTATION.md). Aggregations must exclude test data in production and use explicit date/timezone boundaries. Avoid returning all member records to the browser. Apply pagination, safe sort allowlists, and rate limits to exports.

## Core screens

| Screen | Key actions | Important safeguards |
|---|---|---|
| Overview | Date range and KPI summaries | Label payment revenue vs membership counts clearly |
| Registrations | Filter pending/approved/rejected | State transition confirmation and duplicate-submit protection |
| Registration detail | Review applicant, plan/date/payment | Captured-payment rejection warning and refund path |
| Members | Search and view member timeline | No cross-role privilege elevation |
| Payments | Filter and record manual payment | Amount/method validation and audit |
| Plans | Create/edit/publish/archive | Snapshot history; admin-only |
| Reports | Period summaries | Permission check, bounded queries, privacy-aware export |

## Workflows

Pending request review uses `GET /admin/registrations?status=pending`. Staff checks relevant details and invokes the approve or reject endpoint. After approval, the dashboard shows membership status separately from payment status. Manual collections are recorded via the payment endpoint and never used as a substitute for approving a request.

## Examples

Dashboard cards may show “Pending approval: 8”, “Active memberships: 112”, and “Payments received this month: INR …” as distinct metrics. These values should come from server aggregates with a displayed date range, not client-side arithmetic over a partial page.

## Dependencies

Relies on registration/payment models, staff authorization, reporting endpoint, and the shared UX patterns in [UI/UX Guidelines](UI-UX-GUIDELINES.md).

## Implementation considerations

Do not expose password hashes, full provider payloads, or secrets in admin screens. Maintain an audit event for approvals, rejections, manual payment, plan edits, account disablement, and refunds. Provide empty states, filters, pagination, and clear time-zone handling.

## Acceptance criteria

- Staff can complete approval/rejection and payment-recording flows without bypassing server validation.
- Admin-only settings are inaccessible to staff and members at the API level.
- Reports are bounded, correctly labeled, and do not combine payment/membership metrics.
- All consequential actions are attributable and recoverable/auditable.
