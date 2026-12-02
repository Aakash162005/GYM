# Deployment Guide

## Purpose

Provide a release and environment blueprint for Vercel, Render, and MongoDB Atlas.

## Scope

Development, staging, and production deployment topology. Exact dashboard controls and vendor pricing may change; verify current provider instructions when provisioning.

## Functional requirements

- Serve frontend and API over HTTPS.
- Keep database and provider secrets in platform secret stores.
- Isolate staging from production database, credentials, webhook URLs, and member data.
- Provide health checks, logs, backups, and rollback procedure.
- Configure webhooks only after public HTTPS endpoints are available.

## Technical requirements

### Environments

| Setting | Development | Staging | Production |
|---|---|---|---|
| Frontend | Vite local | Vercel preview/custom staging | Vercel production domain |
| API | Local Express | Render staging service | Render production service |
| Database | Local/test MongoDB | Separate Atlas database/cluster | Production Atlas cluster |
| Integrations | Mock/sandbox | Razorpay test + Meta test config | Live credentials after approval |

### Deployment sequence

1. Provision Atlas database, restricted database user, network access, and backups.
2. Deploy Express API on Render; set validated environment variables and `CLIENT_ORIGIN`.
3. Verify `/api/v1/health`, API logs, and database connection without leaking connection data.
4. Deploy React/Vite app on Vercel with `VITE_API_BASE_URL` pointing to API.
5. Configure exact CORS origins, secure cookie domain/samesite behavior, and HTTPS.
6. Configure Razorpay webhook URL/secret and required events; test signature and duplicate handling.
7. Configure Meta webhook verification, access token, phone-number ID, and approved templates.
8. Run smoke checks, backup/restore check, and role-based workflows before launch.

## Example backend configuration names

`NODE_ENV`, `PORT`, `MONGODB_URI`, `CLIENT_ORIGIN`, `GYM_TIMEZONE`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_APP_SECRET`, `WHATSAPP_GRAPH_API_VERSION`, and the configured WhatsApp template names. These are names only; supply real values via secret management. Never commit `.env` values. For local development, run `npm run setup:env` from `backend/` to generate an ignored `.env` with fresh development JWT secrets; set `MONGODB_URI` to an available local database or a newly rotated Atlas URI.

## Workflow and rollback

Deploy API changes compatibly before frontend changes. For schema/index changes, use additive changes first; verify health and representative read/write flows, then remove obsolete fields in a later release. Rollback application code without rolling back or deleting valid payment/member history. Preserve webhook replay/reconciliation capability during deployment.

## Dependencies

Deployment depends on security configuration in [Security Guidelines](SECURITY-GUIDELINES.md), integration setup in [Payment Integration](PAYMENT-INTEGRATION.md) and [WhatsApp Automation](WHATSAPP-AUTOMATION.md), and test gates in [Testing Strategy](TESTING-STRATEGY.md).

## Implementation considerations

Set production gym timezone and currency explicitly. Configure Atlas IP/network restrictions to the extent supported by hosting setup; avoid broad permanent allowlists. Define uptime/backup objectives with the owner. Ensure Vercel rewrites support SPA routes and Render health checks do not expose diagnostics. Do not enable live payments or outbound messaging until sandbox tests and legal/privacy review are complete.

## Acceptance criteria

- Production and staging secrets/data are isolated.
- Health check, CORS, HTTPS, cookies, database access, backups, and provider callbacks are verified.
- A tested rollback and reconciliation procedure exists.
- No secrets are present in build output, repository history, or public logs.
