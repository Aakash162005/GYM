# Future Enhancements

## Purpose

Capture ideas intentionally excluded from the SmartGym MVP without implying they are committed or currently supported.

## Scope

Potential post-MVP capabilities for the same gym. Any scope expansion must preserve single-gym operations and existing historical data unless separately approved.

## Candidate enhancements

| Candidate | Potential value | Prerequisites / risks |
|---|---|---|
| Renewal flow and reminders | Reduce membership lapses | Define renewal timing, price changes, grace periods, and new-term linkage |
| Staff permission sets and MFA | Reduce operational risk | Role matrix, recovery process, account provisioning policy |
| Email/SMS notifications | Alternative delivery | Provider, consent, templates, opt-out and cost policy |
| Attendance tracking | Member engagement/operations | Entry method, privacy, retention, device/integration selection |
| Class and trainer scheduling | Expand service management | Capacity, booking, cancellation, trainer access model |
| Expense and accounting exports | Better financial reporting | Tax/accounting requirements and reconciliation policies |
| Member documents and e-sign | Digital onboarding | Retention, access controls, legal review |
| Progressive web app | Installable mobile experience | Offline/privacy behavior and notification strategy |
| Analytics and cohort reports | Better business insights | Data minimization, metric definitions, export permissions |
| Multiple gyms / tenancy | Future franchise support | Tenant isolation, pricing, roles, per-gym settings, migrations |

## Functional requirements

Every proposed enhancement must have an approved product requirement, defined user roles, data lifecycle, API contract, privacy impact assessment, and acceptance criteria before it is considered in scope.

## Technical requirements

Preserve compatibility for existing registrations, memberships, payments, and consent history. Do not add a `gymId`/tenant abstraction prematurely; multi-tenancy is outside the initial one-gym scope.

## Workflow

Prioritize by owner need and user impact, assess data/security implications, update the architecture and docs, then add a roadmap phase with measurable acceptance criteria. Preserve compatibility for existing registrations, memberships, payments, and consent history.

## Examples

A renewal should normally create a distinct membership period and payment transaction linked to the prior member, rather than overwriting the old membership dates. A future multi-gym product would require a dedicated tenant isolation design and migration plan before implementation.

## Dependencies

Enhancement proposals depend on current contracts in [Database Design](DATABASE-DESIGN.md), [Product Requirements](PRODUCT-REQUIREMENTS.md), and [Security Guidelines](SECURITY-GUIDELINES.md).

## Implementation considerations

These candidates are ideas, not requirements. Verify business value, operational capability, legal/privacy requirements, provider availability, and support burden before committing. Do not promise delivery timelines without estimation.

## Acceptance criteria

- Enhancements are clearly distinguished from MVP scope.
- Each candidate identifies key dependencies and risks.
- No candidate silently changes confirmed approval, date, payment, history, consent, or single-gym rules.
