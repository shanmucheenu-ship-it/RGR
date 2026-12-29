# 📸 RGR Camera Rental — Professional Full-Stack Web Platform
### ஆர்ஜிஆர் கேமரா ரெண்டல் — முழுமையான இணையதளம் மற்றும் முன்பதிவு அமைப்பு

[![React](https://img.shields.io/badge/React-19.3-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8.3-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-v4.3-38B2AC?logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Express](https://img.shields.io/badge/Express-4.19-000000?logo=express&logoColor=white)](https://expressjs.com/)
[![SQLite/LibSQL](https://img.shields.io/badge/LibSQL-Turso_SQLite-4A154B?logo=sqlite&logoColor=white)](https://turso.tech/)

A production-ready camera rental booking, inventory tracking, and customer management platform created specifically for **RGR Camera Rental** in Coimbatore, Tamil Nadu.

---

## 🌟 Key Features

### 1. Customer-Facing Web Experience
- **Bilingual Support (English + தமிழ்):** All landing sections, camera cards, booking forms, rental rules, and status tracking include native Tamil translations alongside English.
- **Scroll-to-Reveal Animation Engine:** Smooth IntersectionObserver-driven scroll reveal animations (`.reveal-up`, `.reveal-scale`, `.reveal-fade`) with staggered delays across all pages.
- **Mobile-Optimized 2-Column Grid:** On smartphones, camera cards display in a clean 2-column layout (`grid-cols-2`) allowing users to compare two cameras side-by-side with prices, specifications, and instant "Book Now" / "Details" buttons.
- **Unified Studio Stage Presentation:** High-definition camera images presented on a seamless white studio stage with real-time availability badges and zero background color clashes.
- **Exact Booking Form Flow:** Structured step-by-step equipment booking:
  - **Section A:** Customer details (Primary mobile, friend/relative contact, alternate phone)
  - **Section B:** Camera body selection (Canon 760D, 1500D, 1300D, 6D Full Frame, 200D Mark II, Nikon D7100, etc.)
  - **Section C:** Compatible lens selection with automatic camera-lens filtering
  - **Section D & E:** Rental pickup date/time and return schedule with conflict validation
  - **Section F & G:** Extra battery and accessory options (tripods, collar mics, gimbal)
  - **Section H & I:** Government ID proof verification & rental terms agreement
- **Live Status Tracker (`/booking/:reference`):** Customers track their booking status in real time and retrieve their secure verification code upon admin confirmation.

### 2. Administrator Operations Portal (`/admin`)
- **Protected Authentication (`/admin/login`):** JWT session authentication stored in HTTP-only cookies with bcrypt password encryption.
- **Real-Time Analytics Dashboard (`/admin`):** Live counters for pending requests, confirmed bookings, today's pickups, today's returns, and ready inventory.
- **Booking Management (`/admin/bookings`):** Search by customer name, reference number, or phone number with status filters (*All, Pending, Confirmed, Rejected*).
- **Booking Detail & Conflict Detection Engine (`/admin/bookings/:id`):**
  - Displays customer identity verification details, schedule, and equipment.
  - **Smart Conflict Detector:** Automatically detects overlapping bookings for the same camera model during the requested date range.
  - **One-Click Approval:** Issues a tamper-proof Booking Code (e.g., `RGR-BK-2026-981`) and automatically dispatches a WhatsApp alert.
  - **Rejection Flow:** Captures reason for rejection and updates the customer instantly.
- **Inventory Tracking (`/admin/inventory`):** Comprehensive equipment manager to add, edit, or adjust camera fleet stock, maintenance statuses, and daily rental rates.
- **WhatsApp Dispatch Audit Log (`/admin/notifications`):** Full audit trail of dispatched messages, delivery status, mock logging, and retry mechanisms.

### 3. Automated WhatsApp Cloud API Integration
- **Direct WhatsApp Messaging:** Powered by Meta Graph API v20.0.
- **Zero-Failure Mock Fallback:** When Meta credentials (`WHATSAPP_TOKEN`, `WHATSAPP_PHONE_ID`) are unconfigured, the system runs seamlessly in Mock Mode, logging formatted messages to the server console and saving audit records without crashing or blocking bookings.
- **Meta Webhook Support:** Endpoints for Meta hub verification challenge and incoming message status receipts.

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons, React Router v7, React Hook Form, Zod |
| **Backend** | Node.js, Express, TypeScript, LibSQL / SQLite, JWT, BcryptJS, Cookie-Parser, CORS |
| **Database** | LibSQL / Turso Cloud (with automatic zero-config local SQLite `file:local.db` fallback) |
| **Integrations** | Meta WhatsApp Cloud API (Graph API v20.0) |
| **Code Quality** | Oxlint (zero warnings), TypeScript Compiler (strict mode) |

---

## 📁 Project Structure

```text
RGR/
├── src/                          # Frontend Application (React 19 + Vite)
│   ├── components/
│   │   ├── layout/               # Navbar, Footer
│   │   └── ui/                   # Logo, ScrollReveal, ScrollRevealManager
│   ├── lib/
│   │   ├── data.ts               # Camera inventory, lens options & specs
│   │   └── utils.ts              # Formatting, date helpers, class merging
│   ├── pages/
│   │   ├── HomePage.tsx          # Hero, 2-column mobile camera fleet, features
│   │   ├── CamerasPage.tsx       # Equipment lineup with search & filter
│   │   ├── CameraDetailPage.tsx  # In-depth specs, lens compatibility, booking
│   │   ├── BookingPage.tsx       # Multi-step rental booking form
│   │   ├── BookingStatusPage.tsx # Public tracking by reference code
│   │   ├── RentalRulesPage.tsx   # Bilingual rental terms & guidelines
│   │   ├── ContactPage.tsx       # Location, store hours, WhatsApp contact
│   │   └── admin/                # Admin Portal (Login, Dashboard, Inventory)
│   ├── App.tsx                   # Routes & ScrollRevealManager mounting
│   ├── main.tsx                  # Application entry point
│   └── index.css                 # Tailwind v4 theme, animations & utilities
│
├── server/                       # Backend Application (Node.js + Express)
│   ├── src/
│   │   ├── config/               # Environment variable validation
│   │   ├── db/                   # Database client, migrations & seed scripts
│   │   ├── middleware/           # Admin authentication & rate limiting
│   │   ├── routes/               # API endpoints (auth, bookings, admin, webhook)
│   │   ├── services/             # WhatsApp Cloud API service & mock handler
│   │   └── index.ts              # Express server bootstrap
│   ├── package.json
│   └── tsconfig.json
│
├── .vscode/                      # Editor settings for CSS & Tailwind v4
├── package.json                  # Root dependencies & scripts
├── tsconfig.json                 # TypeScript project references
└── README.md                     # Documentation
```

---

## 🚀 Quick Start Guide

### 1. Prerequisites
- **Node.js** v18.0.0 or higher
- **npm** v9.0.0 or higher

### 2. Install Dependencies

Install root (frontend) and server (backend) dependencies:

```bash
# Install frontend dependencies
npm install

# Install server dependencies
cd server
npm install
cd ..
```

### 3. Environment Configuration

Copy `.env.example` to create your local `.env`:

```bash
# On Windows PowerShell:
Copy-Item .env.example .env

# On Linux/macOS:
cp .env.example .env
```

Default local configuration in `.env`:
```env
PORT=3001
NODE_ENV=development
CLIENT_URL=http://localhost:5173

# Local SQLite (works immediately without any external cloud setup)
TURSO_DATABASE_URL=file:local.db
TURSO_AUTH_TOKEN=

# Admin Login Defaults
JWT_SECRET=rgr_camera_rental_secret_key_change_in_production_2026
ADMIN_EMAIL=admin@rgr.com
ADMIN_PASSWORD=admin123

# WhatsApp Cloud API (Optional - leave blank for automated Mock Mode)
WHATSAPP_TOKEN=
WHATSAPP_PHONE_ID=
WHATSAPP_VERIFY_TOKEN=rgr_whatsapp_webhook_token_2026
```

### 4. Database Setup (Migrations & Seed)

Run the automated migrations to generate database tables and seed initial inventory and admin user:

```bash
npm run db:migrate
npm run db:seed
```

### 5. Running the Application

Open two terminal windows:

**Terminal 1 — Backend API Server:**
```bash
npm run server
# Server listening at http://localhost:3001
# Health check: http://localhost:3001/api/health
```

**Terminal 2 — Frontend Dev Server:**
```bash
npm run dev
# Frontend ready at http://localhost:5173
```

---

## 🔐 Default Administrator Login

| Credential | Value |
|---|---|
| **Portal URL** | `http://localhost:5173/admin/login` |
| **Email** | `admin@rgr.com` |
| **Password** | `admin123` |

*(To change admin credentials, edit `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env` and rerun `npm run db:seed`)*

---

## 📜 Available NPM Scripts

| Command | Description |
|---|---|
| `npm run dev` | Starts the Vite frontend dev server on port `5173` |
| `npm run server` | Starts the Express backend in development watch mode |
| `npm run server:start` | Runs the compiled server production bundle |
| `npm run build` | Compiles TypeScript and builds the frontend production bundle |
| `npm run build:all` | Compiles and builds both the frontend and backend |
| `npm run lint` | Runs `oxlint` across all files for instant code quality checks |
| `npm run db:migrate` | Runs database migrations on SQLite / LibSQL |
| `npm run db:seed` | Seeds cameras, lenses, admin user, and sample bookings |
| `npm run preview` | Previews the built frontend production output |

---

## 📲 Meta WhatsApp Cloud API Integration

To enable direct WhatsApp messages to customers when bookings are confirmed:

1. Create a **Business App** on the [Meta for Developers Portal](https://developers.facebook.com/).
2. Add the **WhatsApp** product.
3. Obtain your **Permanent Access Token** and **Phone Number ID**.
4. Set the credentials in your `.env` file:
   ```env
   WHATSAPP_TOKEN=EAAG...your_meta_token...
   WHATSAPP_PHONE_ID=109283746501928
   WHATSAPP_VERIFY_TOKEN=rgr_whatsapp_webhook_token_2026
   ```
5. Configure the Webhook in Meta Dashboard:
   - **Callback URL:** `https://your-domain.com/api/whatsapp/webhook`
   - **Verify Token:** `rgr_whatsapp_webhook_token_2026`
   - Subscribe to the `messages` event.

> **Note:** If WhatsApp API keys are not provided, the application runs in **Mock Mode**, logging formatted WhatsApp messages to the backend console so that local development and testing never stall.

---

## 🌐 Production Deployment

### Turso Cloud Database (Optional)
If deploying to the cloud:
1. Install Turso CLI: `curl -sSfL https://get.tur.so/install.sh | bash`
2. Create database: `turso db create rgr-db`
3. Retrieve database URL: `turso db show rgr-db --url`
4. Create an authentication token: `turso db tokens create rgr-db`
5. Configure in your production `.env`:
   ```env
   TURSO_DATABASE_URL=libsql://rgr-db-<org>.turso.io
   TURSO_AUTH_TOKEN=<your_turso_token>
   ```

### Deploying Frontend and Backend
- **Frontend (Vercel / Netlify / Cloudflare Pages):**
  - Build command: `npm run build`
  - Output directory: `dist`
  - Set `VITE_API_URL` to point to your backend API URL.
- **Backend (Render / Railway / Fly.io / VPS):**
  - Root directory: `server`
  - Build command: `npm run build`
  - Start command: `npm start`
  - Configure environment variables from `.env` in your hosting dashboard.

---

## 📄 License
Commercial proprietary software developed for **RGR Camera Rental**, Coimbatore.  
All rights reserved © 2026.
#   R G R - C A M  
 