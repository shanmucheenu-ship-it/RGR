# RGR Camera Rental — Vercel Production Deployment Checklist

## 1. Backend (`RGR/server`) Environment Variables
Set these in your Vercel project settings (never commit to Git):
- [ ] `NODE_ENV=production`
- [ ] `JWT_SECRET=<64-char random cryptographic string>` (server refuses startup if missing or dev default)
- [ ] `ADMIN_EMAIL=<owner-email>`
- [ ] `ADMIN_PASSWORD=<strong-unique-password>`
- [ ] `TURSO_DATABASE_URL=libsql://<your-db>-<org>.turso.io`
- [ ] `TURSO_AUTH_TOKEN=<your-turso-auth-token>`
- [ ] `CLIENT_URL=https://<customer-domain>`
- [ ] `ADMIN_URL=https://<admin-domain>`
- [ ] `CORS_ORIGINS=https://<customer-domain>,https://<admin-domain>`
- [ ] `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_ID`, `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_APP_SECRET` (if using live Meta WhatsApp Cloud API)

## 2. Customer Frontend (`RGR/`) Deployment
- [ ] Deploy from `RGR/` root using `vercel.json`.
- [ ] Verify `/api/*` rewrites route to your `RGR/server` service.
- [ ] Verify `IntroLoader` plays `/cam-intro.mp4` on desktop and `/cam-intro-mobile.mp4` on mobile.

## 3. Admin Panel (`rgr-admin/`) Independent Deployment
- [ ] Create a **separate** Vercel project with Root Directory = `rgr-admin`, Framework = `Vite`.
- [ ] Set `VITE_API_BASE_URL=https://<your-backend-domain>` (no trailing slash).
- [ ] Verify `rgr-admin/vercel.json` SPA rewrite handles nested routes (`/bookings/:id`, `/customers/:id`).
- [ ] Verify login, dashboard charts, PDF export, and cross-origin cookies/Bearer auth work over HTTPS.

## 4. Post-Deploy Smoke Checks
- [ ] `GET https://<backend>/api/health` returns `{"status":"ok","database":"turso_remote"}`.
- [ ] Change initial Owner password via `/profile` after first login.
- [ ] Verify unauthorized `GET /api/admin/stats` returns `401`.
