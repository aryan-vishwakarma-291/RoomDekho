# RoomDekho — Deployment & Local Setup Guide

**Status:** Pre-Deployment Ready (Phases 1–6 Complete; Phase 7 Steps 1–2 Complete; Live Deploy Pending)  
**Last Updated:** 2026-12-26

---

## 1. Local Prerequisites

Verified on this machine:
- **Node.js:** `v22.18.0` (recommended: Node `22` LTS on Render; `@firebase/*` prints an `>=24.12.0` advisory but runs cleanly on `22.18.0`)
- **npm:** `10.9.3`
- **Git:** `2.50.1.windows.1`

Required external services:
- **MongoDB Atlas** (cluster + least-privilege database user + network allowlist)
- **Firebase** (Authentication enabled with Email/Password + Admin SDK service account credentials)
- **Cloudinary** (image upload storage)
- **GitHub** (source repository)
- **Render** (backend Web Service)
- **Vercel** (frontend static SPA)

## 2. Local Development Setup

```powershell
# Backend (http://localhost:5000)
cd server
npm install
copy .env.example .env   # Fill in local credentials (never commit .env)
npm run dev

# Frontend (http://localhost:5173)
cd client
npm install
copy .env.example .env   # Fill in VITE_* values (never commit .env)
npm run dev
```

Verify locally before pushing:
```powershell
npm --prefix server run check
npm --prefix server test
npm --prefix client run lint
npm --prefix client run build
```

## 3. Required Environment Variable Names (No Secret Values!)

> **Never commit real values, `.env` files, or Firebase service account JSON files.** Set values only in local `.env` files (gitignored) and platform dashboards.

### Render — Backend (`server`)
| Variable Name | Notes |
| --- | --- |
| `NODE_ENV` | Set to `production` (enables fail-fast env checks, `trust proxy = 1`, and `5xx` error masking) |
| `PORT` | Injected automatically by Render (`server.js` binds `process.env.PORT`) |
| `CLIENT_ORIGIN` | **Required in production.** Exact Vercel frontend origin (comma-separated if multiple; trailing slashes are stripped automatically) |
| `MONGODB_URI` | MongoDB Atlas SRV connection string |
| `FIREBASE_PROJECT_ID` | Firebase Admin project ID |
| `FIREBASE_CLIENT_EMAIL` | Firebase Admin service account email |
| `FIREBASE_PRIVATE_KEY` | Service account private key (wrap in quotes with `\n` escaped; normalized in `env.js`) |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret (**server-only**) |
| `NODE_VERSION` *(optional)* | Pin to `22` to match locally tested runtime |

### Vercel — Frontend (`client`)
| Variable Name | Notes |
| --- | --- |
| `VITE_API_BASE_URL` | **Required in production.** Render backend base URL ending in `/api` (e.g., `https://<service>.onrender.com/api`) |
| `VITE_SOCKET_URL` | **Required in production.** Render backend origin **without** `/api` (e.g., `https://<service>.onrender.com`) |
| `VITE_FIREBASE_API_KEY` | Firebase Web App API key |
| `VITE_FIREBASE_AUTH_DOMAIN` | Firebase Auth domain |
| `VITE_FIREBASE_PROJECT_ID` | Firebase project ID |
| `VITE_FIREBASE_STORAGE_BUCKET` | Firebase storage bucket |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Firebase messaging sender ID |
| `VITE_FIREBASE_APP_ID` | Firebase Web App ID |

> **Security Rule:** Never place `MONGODB_URI`, `FIREBASE_PRIVATE_KEY`, `FIREBASE_CLIENT_EMAIL`, or `CLOUDINARY_API_SECRET` in Vercel / `VITE_*` variables.

## 4. Render Backend Deployment Steps

1. Confirm all changes are cleanly committed and pushed to GitHub (`git status` must show zero `.env` or credential files).
2. Create a new **Web Service** on Render connected to the GitHub repository:
   - **Root Directory:** `server`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
3. Add all required Render environment variables listed in Section 3 (use a temporary placeholder for `CLIENT_ORIGIN` only if Vercel URL is not yet created, then update it immediately in Step 6).
4. Deploy and confirm `GET https://<your-render-service>.onrender.com/api/health` returns HTTP `200` with `database: "connected"`.

## 5. Vercel Frontend Deployment Steps

1. Import the same GitHub repository in Vercel:
   - **Root Directory:** `client`
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
2. [`client/vercel.json`](../client/vercel.json) is already configured to rewrite `/(.*)` → `/index.html`, so direct links and page refreshes on `/listings/:id`, `/messages/:id`, `/favorites`, `/enquiries`, `/owner/dashboard`, `/admin`, and `/login` work seamlessly.
3. Add all required Vercel environment variables listed in Section 3 pointing to your live Render URL.
4. Deploy and note the assigned `https://<your-app>.vercel.app` domain.

## 6. Post-Deploy Wiring & Smoke Testing

1. **Update Render `CLIENT_ORIGIN`:** Set it to your exact Vercel production domain (`https://<your-app>.vercel.app`, no trailing slash) and redeploy/restart Render.
2. **Update Firebase Console:** Add `<your-app>.vercel.app` under **Authentication → Settings → Authorized domains**.
3. **Optional — Promote Admin Account:** Run locally against production MongoDB Atlas (never via HTTP):
   ```powershell
   npm --prefix server run admin:promote -- --email your-admin@example.com
   ```
4. **Optional — Demo Seed Cleanup:** Decide whether to remove the 15 demo discovery listings before launch:
   ```powershell
   npm --prefix server run seed:demo:clean
   ```
5. **Live Smoke Tests:**
   - `GET /api/health` returns `200` (`environment: "production"`, `database: "connected"`).
   - Direct reload on `/listings`, `/listings/:id`, `/login`, `/favorites`, `/messages`, `/owner/dashboard`, `/admin` never returns Vercel `404`.
   - Guest browsing, filtering, sorting, pagination, and detail gallery work without login.
   - Renter register/login, favourite toggle persistence, enquiry submission (`availabilityStatus` unchanged), report dialog, and real-time Socket.IO messaging + unread counts work across two browser sessions.
   - Owner listing create/edit/Cloudinary upload/manual availability/delete cleanup work.
   - Admin `/admin` console loads KPIs, suspends/reactivates a test user (verifying immediate `403` + socket disconnect), moderates a listing, and resolves a report.
   - Security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Cross-Origin-Resource-Policy: cross-origin`, no `X-Powered-By`) and `429` rate limits respond cleanly.

## 7. Common Troubleshooting

- **CORS / Socket.IO blocked:** Verify Render `CLIENT_ORIGIN` matches the exact Vercel origin (`https://...`) and check Firebase Authorized Domains.
- **Production frontend config error (`CONFIG_ERROR`):** Confirm both `VITE_API_BASE_URL` and `VITE_SOCKET_URL` are set in Vercel and trigger a redeploy (Vite embeds `VITE_*` vars at **build time**).
- **Render startup crash (`CLIENT_ORIGIN environment variable is required in production.`):** Add `CLIENT_ORIGIN` in Render dashboard before starting.
- **Firebase `private_key` error:** Keep literal `\n` escaped inside the single-line env var value; `normalizePrivateKey()` in `server/src/config/env.js` converts them at runtime.
- **Deep link `404` on Vercel:** Confirm **Root Directory** is `client` so Vercel picks up `client/vercel.json`.
- **Render free-tier cold start:** First request after idle may take several seconds.
