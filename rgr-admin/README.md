# RGR Camera Rental — Standalone Admin Panel (`rgr-admin`)

Independent React + TypeScript + Vite administrative console for RGR Camera Rental, running on port **5174** and deployable as a standalone Vercel project.

## Local Development

1. Ensure the backend (`RGR/server`) is running on `http://localhost:3001`:
   ```bash
   npm --prefix ../RGR run server
   ```
2. Install and start `rgr-admin` on port `5174`:
   ```bash
   npm install
   npm run dev
   ```
3. Open **http://localhost:5174** (Customer website continues running on **http://localhost:5173**).

## Environment Variables

Copy `.env.example` to `.env` for custom environments:
- `VITE_API_BASE_URL`: Leave empty in local development (uses Vite proxy `/api` -> `http://localhost:3001`). In Vercel production, set to your deployed backend URL (e.g. `https://your-rgr-api.vercel.app`).

## Vercel Deployment

1. Create a **new Vercel project** with Root Directory set to `rgr-admin`.
2. Framework Preset: **Vite** (`npm run build`, output directory `dist`).
3. Add environment variable `VITE_API_BASE_URL` pointing to your deployed `RGR/server` URL.
4. In your backend (`RGR/server`) environment variables on Vercel, set `ADMIN_URL` or `CORS_ORIGINS` to include your deployed `rgr-admin` domain so authenticated cross-origin requests and cookies work securely.
5. `vercel.json` handles SPA rewrites for all nested routes (`/bookings/:id`, `/customers/:id`, etc.).
