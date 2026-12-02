# Technology Stack

## Purpose

Record the requested stack, its role, and implementation conventions for SmartGym.

## Scope

Technology selection and integration boundaries for the MVP. Exact package versions should be chosen and pinned during implementation after checking current supported releases.

## Stack

| Layer | Technology | Use |
|---|---|---|
| Web client | React, Vite | Public, member, and staff single-page application |
| Styling | Tailwind CSS | Utility-first responsive styling and shared tokens |
| Routing | React Router | Public and protected route structure |
| HTTP | Axios | API client with normalized errors and token lifecycle |
| Client state | Context API | Auth/session and small cross-route state |
| Charts/icons | Recharts, Lucide React | Accessible dashboard visualizations and icons |
| API | Node.js, Express.js | REST API and integration boundary |
| Authentication | JWT, bcrypt | Signed short-lived access credentials and password hashing |
| Persistence | MongoDB, Mongoose | Document storage, validation, indexes |
| Payment | Razorpay | Online order, checkout, webhook, refund operations |
| Messaging | Official Meta WhatsApp Cloud API | Opt-in template notifications |
| Hosting | Vercel, Render, MongoDB Atlas | SPA, API, and managed database |

## Functional requirements

- API and frontend build and run independently.
- API owns business rules and integration secrets.
- React routes reflect role boundaries, but the server enforces them.
- Shared API DTOs and error envelope are documented and tested.

## Technical requirements

- Pin runtime and package versions using lockfiles; record Node.js LTS version in the repository once selected.
- Use environment-specific configuration; validate required backend configuration at startup.
- Keep Razorpay and Meta SDK/HTTP code behind small adapters.
- Keep Express routes/controllers thin; put registration, membership, payment, and notification workflows in services that use Mongoose models and adapters.
- Use Mongoose schema validation plus service-layer invariants; schema validation alone is insufficient for workflows.
- Use Tailwind configuration/design tokens rather than scattered arbitrary values.
- Add linting, formatting, and automated tests during implementation.

The canonical data contracts and endpoint shapes are [05-DATABASE-DESIGN.md](05-DATABASE-DESIGN.md) and [06-API-DOCUMENTATION.md](06-API-DOCUMENTATION.md). Changes to either contract require updating the dependent frontend/backend documentation and tests.

## Workflow

Developer starts frontend and API separately; Vite proxies `/api` to local Express during development. Production SPA calls the Render API origin over HTTPS. API connects to Atlas using a narrowly scoped database user. Razorpay and Meta calls originate from the backend.

## Example environment variable names

Names only; values must be supplied through local ignored environment files or hosting secret stores:

| Variable | Consumer | Secret? |
|---|---|---|
| `PORT`, `NODE_ENV`, `CLIENT_ORIGIN`, `GYM_TIMEZONE` | API | No, but validate |
| `MONGODB_URI` | API | Yes |
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` | API | Yes |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | API | Yes |
| `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_VERIFY_TOKEN` | API | Yes |
| `VITE_API_BASE_URL` | Frontend | No; never put server secrets in Vite variables |

## Dependencies

Technology choices are constrained by [System Architecture](SYSTEM-ARCHITECTURE.md), [Authentication and Authorization](AUTHENTICATION-AUTHORIZATION.md), and [Deployment Guide](DEPLOYMENT-GUIDE.md).

## Implementation considerations

Do not install integrations until their business flow and test strategy are ready. Avoid overusing Context API for server-owned collections; use focused local state and API calls. Do not assume a browser-provided payment amount. Keep package upgrades separate from feature work and run the test suite after upgrades.

## Acceptance criteria

- Frontend and backend have separate manifests and lockfiles.
- No provider secret is embedded in the frontend bundle or committed.
- Runtime configuration is validated and documented.
- Package versions and runtime support are recorded when code is scaffolded.
