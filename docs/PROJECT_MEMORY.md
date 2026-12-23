# RoomDekho — Project Memory

**Last Updated:** 2026-12-23  
**Current Phase:** Phase 2 Implemented (Backend + Frontend Auth Code Complete & Verified by Unit Tests/Lint/Build; Live End-to-End Test Pending `client/.env`)

> **Continuity File:** Read this file together with `AGENTS.md` and `docs/DEVELOPMENT_PHASES.md` at the start of every new session. Keep it concise, accurate, and free of any secrets.

---

## 1. Project Purpose & Confirmed Requirements
- **RoomDekho** is an enquiry-based room and rental accommodation marketplace connecting renters with property owners.
- **Categories:** Individual rooms (`room`), PG accommodations (`pg`), flats (`flat`), apartments (`apartment`).
- **Roles:** `renter`, `owner`, `admin`.
- **Mandatory Business Rules:**
  - Public browsing works without login.
  - Protected actions require login (Firebase Auth).
  - Express verifies Firebase ID tokens via Firebase Admin SDK; MongoDB stores profiles & roles.
  - No separate/competing auth system.
  - Owners modify only their own listings.
  - **No online payments** and **no automatic booking confirmation** in the MVP.
  - Enquiries never automatically change room availability; owners update availability manually (`available`, `occupied`, `paused`).
  - Admin-only functionality is strictly protected server-side.

## 2. Confirmed Technology Decisions
- Frontend: **React.js (`19.3.1`) + Vite (`8.4.3` / `8.4.4`)**
- Styling: **Tailwind CSS (`@tailwindcss/vite`)**
- Routing: **React Router (`react-router-dom`)**
- Icons: **Lucide React (`lucide-react`)**
- **Frontend Auth (`client/` — Phase 2):** **Firebase JS SDK (`firebase`), React Context (`AuthProvider`), `ProtectedRoute`, `RoleRoute`**
- **Backend (`server/` — Phase 2):** **Node.js (ES modules, `"type": "module"`) + Express (`express`), Mongoose (`mongoose`), `firebase-admin` (`^14.7.0`), `dotenv`, `cors`**, built-in `node:test`
- Planned next: MongoDB `User` model, `requireRole`, `/api/users/*`, `helmet`, `zod`, `express-rate-limit`, Firebase client SDK & auth pages, **Cloudinary**, **Socket.IO**, **HTML5 Geolocation API**
- Planned Deployment: **Vercel** (frontend) + **Render** (backend)

## 3. Environment & Folder Structure
- Permanent Git repository root: `c:\Users\Lenovo\Desktop\RoomDekho` (branch `main`, `.git` preserved, zero commits yet).
- Local toolchain verified on `2026-12-19`: Node `v22.18.0`, npm `10.9.3`, Git `2.50.1.windows.1`.
- Original reference files preserved in `docs/reference/` (`final room dekho.docx`, `final room dekho.pdf`).

Current structure:
```text
RoomDekho/
├── client/
│   ├── .env.example (VITE_API_BASE_URL + VITE_FIREBASE_* — no secrets)
│   ├── public/
│   │   ├── favicon.svg
│   │   └── images/ (5 local sample interior photos)
│   ├── src/
│   │   ├── components/
│   │   │   ├── auth/ (AuthCardLayout, LoadingScreen, ProtectedRoute, RoleRoute)
│   │   │   ├── common/ (Badge, Button, EmptyState, NoticeDialog, SkeletonCard)
│   │   │   ├── layout/ (Navbar, Footer, Layout)
│   │   │   └── listings/ (CategoryCard, ListingCard, ListingPreviewDialog, SearchBar)
│   │   ├── context/ (AuthContext, AuthProvider, PreviewUIContext)
│   │   ├── data/sampleListings.js (9 placeholder listings, IS_PLACEHOLDER_DATA = true)
│   │   ├── pages/ (HomePage, ListingsPage, LoginPage, RegisterPage, OnboardingPage, ProfilePage, NotFoundPage)
│   │   ├── services/ (api.js, firebase.js)
│   │   ├── utils/ (authValidation.js, format.js)
│   │   ├── App.jsx
│   │   ├── index.css (Tailwind v4 @theme design tokens)
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   ├── README.md
│   └── vite.config.js
├── server/
│   ├── .env.example (PORT, NODE_ENV, CLIENT_ORIGIN, MONGODB_URI, FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY — no secrets)
│   ├── package.json (ESM, dev/start/check/test scripts)
│   ├── src/
│   │   ├── config/ (env.js, cors.js, db.js, firebaseAdmin.js)
│   │   ├── controllers/ (healthController.js, userController.js)
│   │   ├── middleware/ (auth.js, authorization.js, errorHandler.js)
│   │   ├── models/ (User.js)
│   │   ├── routes/ (healthRoutes.js, userRoutes.js)
│   │   ├── utils/ (userValidation.js)
│   │   ├── app.js
│   │   └── server.js
│   └── tests/ (authMiddleware.test.js, userApi.test.js)
├── .gitignore (root — protects .env, node_modules, service-account JSONs, dist)
├── docs/ (14 baseline docs + reference/)
├── README.md
└── AGENTS.md
```

## 4. Implemented Features
- **Phase 1 frontend (`client/`):** Implemented — React + Vite + Tailwind CSS v4 + React Router + Lucide React; design tokens from `UI_UX_DESIGN.md`; responsive `HomePage` (`/`), URL-synced client-side `ListingsPage` (`/listings`) with desktop filter sidebar + mobile `<dialog>` filter drawer, `NotFoundPage` (`*`), sticky `Navbar` with mobile `<dialog>` drawer, `Footer`, `SearchBar`, `CategoryCard`, `ListingCard`, `ListingPreviewDialog`, `NoticeDialog` (honest notices for Phase 2–5 features), `Badge`, `Button`, `EmptyState`, `SkeletonCard`, and 5 locally generated interior photos in `client/public/images/`.
- **Data state:** Temporary **placeholder sample data only** (9 sample listings in `client/src/data/sampleListings.js`). Clearly labeled throughout the UI.
- **Verified checks:** `npm --prefix client run lint` (`oxlint`: 0 warnings, 0 errors, 70ms), `npm --prefix client run build` (`vite build`: succeeded in `1.46s`), compiled Tailwind v4 CSS/token audit, and Node ESM data/image integrity check (`9` listings, `0` missing images, `0` invalid categories/statuses).
- **Phase 2, Step 1 backend foundation (`server/`):** Implemented — ES-module Express server (`app.js`, `server.js`), `dotenv` config (`config/env.js`), strict CORS allowlist (`config/cors.js`), Mongoose connection/status helper (`config/db.js`), `GET /api/health` route & controller, centralized `404` & error handler (`middleware/errorHandler.js`), `server/.env.example`, and root `.gitignore`.
- **Verified backend checks:** `npm --prefix server run check` (`node --check` on all 8 files passed), `GET /api/health` returned `200` (`database: "disconnected"` when `MONGODB_URI` is unset in dev), `GET /api/unknown` returned `404`, CORS allowed `http://localhost:5173` and rejected `https://evil.example` with `403`, and `git check-ignore` confirmed `.env` & `*firebase-adminsdk*.json` are ignored. `npm audit`: 0 vulnerabilities.
- **Phase 2, Step 2 (Firebase Admin SDK backend):** Implemented — `firebase-admin` (`^14.7.0`) installed (`0` audit vulnerabilities), `config/env.js` (`normalizePrivateKey`, `isFirebaseConfigured`), `server/.env.example` updated with `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, `config/firebaseAdmin.js` (lazy singleton init, `verifyFirebaseIdToken` with `checkRevoked: true`, safe `503` when unconfigured), `middleware/auth.js` (`extractBearerToken`, `createVerifyFirebaseToken`, `verifyFirebaseToken` verifying ID tokens & stripping untrusted claims like `role`), optional startup init in `server.js`, and 14 unit/integration tests in `server/tests/authMiddleware.test.js` (`node --test`: **14/14 passed**).
- **Phase 2, Step 3 (`User` model, RBAC & `/api/users/*` APIs):** Implemented — Mongoose `User` model (`models/User.js`, roles `renter` / `owner` / `admin`, status `active` / `suspended`, unique `firebaseUid` & `email`, `serializeUser`), strict validation & field whitelisting (`utils/userValidation.js`), `attachUser` / `authenticate` / `requireRole` middleware (`middleware/authorization.js` with `404` missing profile & `403 ACCOUNT_SUSPENDED` enforcement), `POST /api/users/sync`, `GET /api/users/me`, `PATCH /api/users/me` (`controllers/userController.js`, `routes/userRoutes.js`), Mongoose `ValidationError`/`11000` handling in `errorHandler.js`, and tests in `server/tests/userApi.test.js` (`node --test`: **24/24 passed**, 0 warnings). Real `app.js` unauthenticated probes returned `401` on all 3 routes.
- **Phase 2, Step 4 (Frontend Firebase Auth):** Implemented — `firebase` installed (`0` audit vulnerabilities), `client/.env.example`, `services/firebase.js` (safe lazy init + error code mapper), `services/api.js` (Bearer ID token wrapper for `/api/users/sync`, `/api/users/me` GET/PATCH), `utils/authValidation.js` (`15/15` assertions passed), `AuthContext` / `AuthProvider` (persistent `browserLocalPersistence` + `onAuthStateChanged` + observer race guard + suspended sign-out + `/onboarding` fallback), `LoadingScreen`, `ProtectedRoute`, `RoleRoute`, `AuthCardLayout`, `LoginPage` (`/login`), `RegisterPage` (`/register` with `renter`/`owner` role selector), `OnboardingPage` (`/onboarding`), `ProfilePage` (`/profile`, editable `fullName`/`phone`/`city`, read-only verified role & status), and `Navbar` auth integration. `oxlint` (**0 warnings, 0 errors**, 34 files) and `vite build` (**passed**, `2.07s`).
- **External services:** MongoDB Atlas and Firebase Admin SDK configured locally in `server/.env` (7 env vars present; never read or committed). **`client/.env` does not exist yet** — user must copy `client/.env.example` and add Firebase Web App keys to test live sign-up/login/logout end-to-end.
- **Not verified in live browser / live Firebase client flow yet:** Automated Chrome checks (`T-102`, `T-103`) remain blocked (`DevToolsActivePort` missing). Live end-to-end email/password auth + MongoDB sync awaits `client/.env`.
- **Not implemented yet:** Listing CRUD & Cloudinary uploads (Phase 3), live MongoDB discovery/favorites/detail page (Phase 4), enquiries & Socket.IO messaging (Phase 5), admin dashboard & reports (Phase 6), and deployment (Phase 7).

## 5. Planned Environment Variable Names (No Secret Values!)
- **Client (`client/.env`):** `VITE_API_BASE_URL`, `VITE_SOCKET_URL`, `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`
- **Server (`server/.env`):** `PORT`, `NODE_ENV`, `CLIENT_ORIGIN`, `MONGODB_URI`, `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`

## 6. Known Bugs & Limitations
- No build or lint errors.
- Automated browser responsive/navigation checks (`T-102`, `T-103` at `360px`, `768px`, `1280px`) could **not** run because Chrome remote debugging (`DevToolsActivePort`) was unavailable in the local browser environment. Manual/browser verification should be completed via `npm run dev` or after enabling `chrome://inspect/#remote-debugging`.
- `sample-studio` image generation failed with transient HTTP 503; the 2 studio sample listings reuse `sample-flat.jpg` and `sample-room.jpg` cleanly.
- Note: `npm install firebase-admin` showed an engine advisory (`@firebase/util@1.15.4` requests Node `>=24.12.0` vs local `v22.18.0`); all 14 `node --test` tests executed cleanly on Node `v22.18.0`.
- External service accounts: MongoDB Atlas connected locally; Firebase Admin credentials (`FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`) still need to be added to local `server/.env`; Cloudinary, Vercel, and Render are not needed yet.

## 7. Pending Tasks
- Run manual/browser visual verification for Phase 1 (`360px`, `768px`, `1280px`, drawer/dialog interactions, `/` → `/listings` → `/does-not-exist`).
- User approval to begin **Phase 2** (Firebase Authentication, user profiles, MongoDB role sync, minimal Express auth foundation).
- Phases 3–7 sequentially after Phase 2 verification.

## 8. Last Completed Work
- `2026-12-23`: Completed **Phase 2, Step 4 (Frontend Firebase Auth)** — installed `firebase`, added `client/.env.example`, `firebase.js`, `api.js`, `authValidation.js`, `AuthContext` / `AuthProvider`, `LoadingScreen`, `ProtectedRoute`, `RoleRoute`, `AuthCardLayout`, `LoginPage`, `RegisterPage`, `OnboardingPage`, `ProfilePage`, integrated `main.jsx`/`App.jsx`/`Navbar.jsx`/`Footer.jsx`. Verified `oxlint` (**0 warnings, 0 errors**), `vite build` (`2.07s`), and `authValidation` (15 assertions). Live auth awaits `client/.env`.

## 9. Exact Next Recommended Task
- Copy `client/.env.example` to `client/.env`, fill in Firebase Web App `VITE_FIREBASE_*` keys, run `server` + `client`, and test live registration (`renter` and `owner`), login, session persistence on reload, `/profile` update, and logout. Once verified, proceed to **Phase 3** (Listing CRUD + Cloudinary + Owner Dashboard).

## 10. Non-Negotiable Reminders for Future Sessions
- Work **one phase at a time**; verify each phase before advancing.
- Do not claim features are done because UI exists — distinguish planned, implemented, tested, and deployed.
- Never write secrets into docs or code; never record unexecuted tests as passed.
- Update relevant docs + `PROJECT_MEMORY.md` + `TASK_TRACKER.md` + `CHANGELOG.md` after every meaningful task/phase.
