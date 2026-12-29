# RGR Camera Rental — Final Security Audit Report

**Audit Date:** 2026-12-25  
**Scope:** `RGR/` (Customer Frontend), `RGR/server/` (Backend API & SQLite/Turso DB), `rgr-admin/` (Standalone Admin Console)  
**Methodology:** Defensive static code analysis, `oxlint`, `npm audit`, architectural & concurrency review, and isolated backend integration testing (`node:test`).  
**Note on Restricted Tooling:** `shannon-main` (autonomous exploitation framework) was **not** executed. Semgrep CLI and OWASP ZAP were not installed in this environment.

---

## 1. Resolved Vulnerabilities & Hardening

| ID | Severity | Issue | Remediation & File |
| :--- | :--- | :--- | :--- |
| SEC-01 | **High** | Hardcoded default `JWT_SECRET` fallback could be used in production | [env.ts](file:///c:/Users/USER/Downloads/RGR/RGR/server/src/config/env.ts): Throws fatal startup error in `NODE_ENV=production` or `VERCEL` if `JWT_SECRET` is missing or equals the dev fallback. |
| SEC-02 | **High** | In-memory-only `withBookingLock` insufficient across distributed serverless instances | [availability.ts](file:///c:/Users/USER/Downloads/RGR/RGR/server/src/services/availability.ts) & [booking.routes.ts](file:///c:/Users/USER/Downloads/RGR/RGR/server/src/routes/booking.routes.ts): Wrapped availability check + booking insert + customer sync inside `db.transaction('write')` (`BEGIN IMMEDIATE` DB-level write lock). |
| SEC-03 | **High** | Public booking submission & status lookup lacked rate limiting; 4-digit references were enumerable | [booking.routes.ts](file:///c:/Users/USER/Downloads/RGR/RGR/server/src/routes/booking.routes.ts): Added `express-rate-limit` (`30/15m` POST, `60/15m` GET) and upgraded references to 8-char cryptographic hex (`crypto.randomBytes(4)`). |
| SEC-04 | **High** | Dependency vulnerabilities (`jspdf`, `zod`, `uuid`, `ws`, `axios`, `react-router`, `vite`) | Upgraded `jspdf@^4.2.1`, `zod@^4.6.7`, removed unused `uuid`, ran non-breaking `npm audit fix`. All 3 packages now report **0 vulnerabilities**. |
| SEC-05 | **Medium** | Raw `id_proof_number` exposed in `GET /api/admin/bookings/:id` | [bookings.routes.ts](file:///c:/Users/USER/Downloads/RGR/RGR/server/src/routes/admin/bookings.routes.ts): Masked to `XXXX-XXXX-<last4>`. |
| SEC-06 | **Medium** | Reflected XSS risk in Meta WhatsApp webhook challenge + missing HMAC/replay protection | [webhook.routes.ts](file:///c:/Users/USER/Downloads/RGR/RGR/server/src/routes/webhook.routes.ts): Forced `text/plain` response on GET, added `X-Hub-Signature-256` HMAC-SHA256 verification (`WHATSAPP_APP_SECRET`), and `webhook_events` deduplication. |
| SEC-07 | **Medium** | Missing defense-in-depth HTTP headers | [index.ts](file:///c:/Users/USER/Downloads/RGR/RGR/server/src/index.ts): Added `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `X-Permitted-Cross-Domain-Policies`, `Permissions-Policy`, and `Strict-Transport-Security` (prod). |
| SEC-08 | **Low** | Database backups could be committed accidentally; `clearCookie` deprecation warning | [RGR/.gitignore](file:///c:/Users/USER/Downloads/RGR/RGR/.gitignore) ignores `*.backup` / `*.audit-backup`; [auth.routes.ts](file:///c:/Users/USER/Downloads/RGR/RGR/server/src/routes/auth.routes.ts) omits `maxAge` on `clearCookie`. |

---

## 2. Verified Security Controls
- **Authentication & RBAC:** `bcrypt` password hashing, JWT with `token_version` revocation, `is_active` enforcement, login rate limiting (`15 req / 15m`), `requireOwner` middleware on pricing/settings/staff/refunds/audit-logs, and protection against deactivating the final active Owner.
- **SQL Injection & XSS:** Parameterized `db.execute({ sql, args })` queries across all routes; 0 occurrences of `dangerouslySetInnerHTML`, `innerHTML`, `eval(`, or `new Function` in either frontend.
- **Financial Integrity:** Integer INR accounting, `idempotency_key` unique constraint on `payments`, refund caps against eligible amounts, and strict separation of refundable security deposits from business revenue.

---

## 3. Remaining Risks & Limitations
- **In-Memory Rate Limiter:** `express-rate-limit` defaults to in-memory storage; on multi-instance Vercel serverless deployments, configure a shared store (e.g., Upstash Redis) for distributed rate limiting.
- **Not Executed:** Semgrep CLI, OWASP ZAP passive proxy scan, and automated multi-browser Playwright UI runs were not executed in this environment.
- **External Secrets:** Production `JWT_SECRET`, `ADMIN_PASSWORD`, `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, `WHATSAPP_APP_SECRET`, and `CORS_ORIGINS` must be configured in Vercel before go-live.
