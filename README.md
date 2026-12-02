# SmartGym

SmartGym is a single-location gym management web application. Its public website supports membership discovery and online registration; the member portal provides membership and payment history; and the staff dashboard manages registration decisions, members, plans, payments, reporting, and consent-based WhatsApp notifications.

> **Development status:** SmartGym includes an in-progress frontend and backend implementation. Review the project documentation before changing behavior; production provider credentials and deployment configuration are not included.

## Local backend setup

1. Install Node.js 20 or newer and make MongoDB available locally, or prepare a **newly rotated** MongoDB Atlas connection string. Do not reuse credentials that have been shared in chat or committed.
2. From `backend/`, run `npm install` and `npm run setup:env`. This creates an ignored `.env` file with fresh development JWT secrets and a local MongoDB URI.
3. If using Atlas, replace `MONGODB_URI` in `backend/.env` with the newly rotated connection string. Keep this value private and do not commit the file.
4. Run `npm run dev`. Optional payment and WhatsApp integrations remain disabled until their server-side credentials and provider configuration are supplied.

Run the frontend separately with `npm run dev` from `frontend/`. Vite proxies `/api` requests to `http://127.0.0.1:5000`, so keep the backend running on its configured port (default `5000`) while using the local website.

## Documentation

The [docs/](docs/) directory is the source of truth for requirements, architecture, data, API contracts, workflows, security, testing, and deployment.

| Document | What it covers |
|---|---|
| [Project overview](docs/PROJECT-OVERVIEW.md) | Product purpose, users, assumptions, and boundaries |
| [Product requirements](docs/PRODUCT-REQUIREMENTS.md) | MVP requirements and acceptance criteria |
| [System architecture](docs/SYSTEM-ARCHITECTURE.md) | Components, trust boundaries, and deployment topology |
| [Technology stack](docs/TECHNOLOGY-STACK.md) | Selected technologies and implementation conventions |
| [Database design](docs/05-DATABASE-DESIGN.md) | Complete MongoDB/Mongoose collections, fields, indexes, examples, and relationships |
| [API documentation](docs/06-API-DOCUMENTATION.md) | REST endpoint contracts, validation, auth, errors, and webhooks |
| [Frontend structure](docs/FRONTEND-STRUCTURE.md) | React application routes, modules, and state |
| [UI/UX guidelines](docs/UI-UX-GUIDELINES.md) | Design system and interaction/accessibility rules |
| [Authentication and authorization](docs/AUTHENTICATION-AUTHORIZATION.md) | Sessions, roles, permissions, and account lifecycle |
| [Registration workflow](docs/REGISTRATION-WORKFLOW.md) | Signup, approval, rejection, and membership dates |
| [Payment integration](docs/PAYMENT-INTEGRATION.md) | Razorpay order, webhook, reconciliation, and refunds |
| [WhatsApp automation](docs/WHATSAPP-AUTOMATION.md) | Consent, templates, delivery, and message triggers |
| [Admin dashboard](docs/ADMIN-DASHBOARD.md) | Staff workflows and operational screens |
| [Member portal](docs/MEMBER-PORTAL.md) | Member-facing account and history features |
| [Validation and error handling](docs/VALIDATION-ERROR-HANDLING.md) | Input contracts, API errors, and recovery |
| [Security guidelines](docs/SECURITY-GUIDELINES.md) | Application and operational controls |
| [Testing strategy](docs/TESTING-STRATEGY.md) | Unit, integration, and end-to-end coverage |
| [Deployment guide](docs/DEPLOYMENT-GUIDE.md) | Vercel, Render, and MongoDB Atlas release guidance |
| [Development roadmap](docs/DEVELOPMENT-ROADMAP.md) | Suggested build sequence and release gates |
| [Future enhancements](docs/FUTURE-ENHANCEMENTS.md) | Deferred ideas and design constraints |

## Product invariants

- One physical gym is supported; there is no tenant or multi-gym model.
- Every online registration requires staff approval.
- A visitor chooses online payment or payment at the gym and chooses today or a future joining date.
- A membership is created only on approval; its dates derive from the approved joining date and the selected plan.
- Membership cannot be active before its start date. Payment state and membership state are separate.
- Membership and payment history is retained; corrections are recorded rather than erasing financial history.
- WhatsApp messages may only be sent where the member has explicitly opted in.

## Cross-document assumptions to confirm before production

The requirements do not specify operating timezone, plan-duration rules, cancellation/refund policy, taxes, or exact identity-verification policy. The docs use these explicit MVP assumptions:

1. The gym has one configurable IANA timezone; `Asia/Kolkata` is the proposed initial value, not a hard-coded system-wide fact.
2. Plans use an integer `durationDays`; membership uses `startsOn` and inclusive `endsOn = startsOn + durationDays - 1 calendar days` in the gym timezone.
3. Prices are stored as integer paise (`pricePaise`); INR is the MVP currency for Razorpay, subject to owner confirmation.
4. A payment received for a request later rejected requires an auditable refund workflow; rejection does not silently erase or relabel the payment.
5. Registration creates a pending user account; the member can authenticate after verification but sees no active membership until approval and the start date.
6. Only a designated administrator creates staff accounts. Fine-grained staff roles can be introduced later; MVP authorization is `admin`, `staff`, and `member`.

These are implementation decisions, not additional confirmed business requirements. Confirm applicable items with the gym owner before production launch.

## Suggested implementation sequence

Read [Development Roadmap](docs/DEVELOPMENT-ROADMAP.md) before implementation. Build and verify the data model and authentication first, then registration/approval, payments, member/admin workflows, and external notifications. Keep provider credentials in deployment secrets, never in source control or documentation.
