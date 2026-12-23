# RoomDekho — Deployment & Local Setup Guide

**Status:** Planned Setup (No application packages or deployment configured yet)  
**Last Updated:** 2026-12-19

---

## 1. Local Prerequisites

Verified on this machine (2026-12-19):
- **Node.js:** `v22.18.0`
- **npm:** `10.9.3`
- **Git:** `2.50.1.windows.1`

External accounts required in later phases:
- **Firebase** (Authentication enabled + Admin SDK service account credentials) — Phase 2
- **MongoDB Atlas** (cluster + database user) — Phase 2/3
- **Cloudinary** (image upload storage) — Phase 3
- **GitHub** (source repository) — Deployment
- **Vercel** (frontend hosting) — Phase 7
- **Render** (backend hosting) — Phase 7

## 2. Planned Local Setup

*(Commands below will become active as `client/` and `server/` are scaffolded in Phases 1–3.)*

```powershell
# Frontend (Phase 1+)
cd client
npm install
npm run dev

# Backend (Phase 2/3+)
cd server
npm install
npm run dev
```

## 3. Required Environment Variable Names

> **Never commit real values or secret keys.** Use `.env` locally (gitignored) and platform dashboards in production.

### Frontend (`client/.env`)
- `VITE_API_BASE_URL` — Backend REST API base URL (e.g., `http://localhost:5000/api`)
- `VITE_SOCKET_URL` — Backend Socket.IO origin (e.g., `http://localhost:5000`)
- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`

### Backend (`server/.env`)
- `PORT` — HTTP server port (default `5000`)
- `NODE_ENV` — `development` | `production`
- `CLIENT_ORIGIN` — Comma-separated allowed CORS origins (e.g., `http://localhost:5173`)
- `MONGODB_URI` — MongoDB Atlas connection string
- `FIREBASE_PROJECT_ID`
- `FIREBASE_CLIENT_EMAIL`
- `FIREBASE_PRIVATE_KEY` — Service account private key (with `\n` escaped when stored in single-line env vars)
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`

## 4. Planned Build & Start Commands

| Service | Build Command | Start / Output |
| --- | --- | --- |
| Frontend (`client/`) | `npm run build` | Static output: `dist/` |
| Backend (`server/`) | `npm install` (no transpile step if pure JS) | `npm start` (`node src/server.js`) |

## 5. Planned Hosting Configuration

### Vercel (Frontend)
- **Root Directory:** `client` (directly under the Git repository root)
- **Framework Preset:** Vite
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **SPA Rewrite:** Add `client/vercel.json` rewriting non-asset routes to `/index.html` so direct links like `/listings/:id` work on reload.
- **Env Vars:** Set all `VITE_*` variables pointing to the Render backend URL and Firebase project.

### Render (Backend)
- **Service Type:** Web Service (Node.js)
- **Root Directory:** `server` (verify path relative to Git repo root)
- **Build Command:** `npm install`
- **Start Command:** `npm start`
- **Health Check Path:** `/api/health`
- **Env Vars:** Set all `server/.env` variables, with `NODE_ENV=production` and `CLIENT_ORIGIN` set to the Vercel domain.

### Firebase Console
- Add both `localhost` and the deployed Vercel domain to **Authentication → Settings → Authorized domains**.

## 6. Deployment Steps (Phase 7)
1. Confirm Git repository root layout and push clean commits to GitHub (no `.env` files).
2. Provision MongoDB Atlas database user & allowlist.
3. Deploy `server/` on Render, set environment variables, and verify `GET /api/health` returns `200`.
4. Deploy `client/` on Vercel with `VITE_API_BASE_URL` and `VITE_SOCKET_URL` pointing to the Render URL.
5. Add Vercel production domain to Render `CLIENT_ORIGIN` and Firebase Authorized Domains.
6. Smoke-test browsing, login, listing CRUD + image upload, enquiries, Socket.IO messaging, and admin route protection on the live URLs.

## 7. Common Troubleshooting Notes
- **CORS errors:** Confirm `CLIENT_ORIGIN` matches the exact Vercel URL (protocol + domain, no trailing slash).
- **Socket.IO fails to connect:** Confirm Render Web Service supports WebSockets and `VITE_SOCKET_URL` uses `https://` matching the Render backend origin.
- **Firebase `private_key` parse error:** Ensure escaped `\\n` sequences are normalized to actual newlines in `firebaseAdmin.js`.
- **404 on React Router deep links:** Ensure `vercel.json` SPA rewrite to `/index.html` is configured.
- **Render free tier cold start:** First request after idle may take several seconds; show friendly loading states in the UI.
