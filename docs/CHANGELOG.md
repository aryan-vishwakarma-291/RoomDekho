# RoomDekho — Changelog

All meaningful changes after each session and phase are recorded here.  
Format inspired by [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

---

## [Unreleased] — Pre-Phase 1 Documentation Baseline

### 2026-12-19 — Initial Project Inspection & Documentation Setup
- Inspected workspace (`c:\Users\Lenovo\Desktop\RoomDekho\RoomDekho` — empty) and verified local toolchain (`Node v22.18.0`, `npm 10.9.3`, `Git 2.50.1.windows.1`).
- Noted parent Git repository root (`../`) and untracked files in parent directory without altering them.
- Created complete documentation structure:
  - `docs/PRD.md`
  - `docs/PROJECT_ARCHITECTURE.md`
  - `docs/SYSTEM_DESIGN.md`
  - `docs/UI_UX_DESIGN.md`
  - `docs/DATABASE_SCHEMA.md`
  - `docs/API_DOCUMENTATION.md`
  - `docs/DEVELOPMENT_PHASES.md`
  - `docs/PROJECT_MEMORY.md`
  - `docs/TASK_TRACKER.md`
  - `docs/TESTING.md`
  - `docs/DEPLOYMENT.md`
  - `docs/SECURITY.md`
  - `docs/DECISIONS.md`
  - `docs/CHANGELOG.md`
  - `README.md`
  - `AGENTS.md`
- Checked cross-document consistency across roles, property categories, business rules, tech stack, and implementation statuses.
- Prepared Phase 1 implementation plan for approval. No application code written yet.

### 2026-12-19 — Repository Directory Normalization
- Kept `c:\Users\Lenovo\Desktop\RoomDekho` (existing `.git` folder) as the permanent repository root.
- Moved all 16 documentation files (`docs/*.md`, `README.md`, `AGENTS.md`) from the nested `RoomDekho/RoomDekho/` folder to the repository root after SHA-256 hash verification.
- Archived original `final room dekho.docx` and `final room dekho.pdf` safely under `docs/reference/`.
- Updated path notes in `AGENTS.md`, `README.md`, `docs/PROJECT_ARCHITECTURE.md`, `docs/DEPLOYMENT.md`, `docs/PROJECT_MEMORY.md`, `docs/TASK_TRACKER.md`, `docs/DECISIONS.md`, and `docs/CHANGELOG.md`.
- Removed the emptied nested `RoomDekho/RoomDekho/` folder and duplicate root reference copies only after hash verification.
- Verified relative Markdown links and `git status` from the repository root. No frontend code implemented yet.

## [0.1.0] — Phase 1: Frontend Foundation (Sample Data Preview)

### 2026-12-19 — Phase 1 Client Implementation
- Scaffolded `client/` with React 19, Vite 8, Tailwind CSS v4 (`@tailwindcss/vite`), `react-router-dom`, and `lucide-react` (0 npm audit vulnerabilities).
- Configured design tokens (`#0F766E` brand teal, slate neutrals, `Inter` & `Plus Jakarta Sans`, shadows, reduced-motion handling, native `<dialog>` animations, `.visually-hidden` skip-link utility) in `client/src/index.css`.
- Built reusable components: `Button`, `Badge`, `EmptyState`, `SkeletonCard`, `NoticeDialog`, `Navbar` (with native `<dialog>` mobile drawer), `Footer`, `Layout`, `SearchBar` (semantic `<search>` landmark), `CategoryCard`, `ListingCard`, and `ListingPreviewDialog`.
- Built pages: `HomePage` (`/`), `ListingsPage` (`/listings` with URL-synced client-side search, category/budget/availability filters, sorting, and mobile filter drawer), and `NotFoundPage` (`*`).
- Added 9 clearly labeled temporary placeholder listings (`client/src/data/sampleListings.js`) and 5 locally generated architectural interior photos (`client/public/images/`).
- Intentionally deferred backend, Firebase, MongoDB, authentication, payments, and live detail routes (Phase 2+). Interactive buttons for login, signup, listing creation, favourites, phone contact, and enquiry show honest Phase 2–5 notice dialogs.
- Verified `npm --prefix client run lint` (0 warnings, 0 errors after moving `CURRENT_YEAR` out of `Footer` render) and `npm --prefix client run build` (passed in `1.44s`).
- Attempted automated browser responsive/navigation verification against `vite preview`; **not executed** because Chrome remote debugging (`DevToolsActivePort`) was unavailable.
- Updated `PROJECT_MEMORY.md`, `DEVELOPMENT_PHASES.md`, `TASK_TRACKER.md`, `TESTING.md`, `UI_UX_DESIGN.md`, `CHANGELOG.md`, `README.md`, and `client/README.md`.

### 2026-12-19 — Phase 1 Verification Audit & Bug Fixes
- Retried live Chrome verification against `vite preview`; still blocked by missing Chrome `DevToolsActivePort` (`chrome://inspect/#remote-debugging` not enabled).
- Completed static/compiled-CSS/data audit and fixed real issues discovered:
  - Added `variant="inverted"` in `client/src/components/common/Button.jsx` and updated the Owner Callout CTA in `HomePage.jsx` to fix a Tailwind v4 class-order conflict where `.text-white` overrode `.text-brand-900` on a white button background.
  - Updated `HomePage.jsx` hero eyebrow badge (`rounded-2xl sm:rounded-full`) and stacked the hero image info bar below the image on `< sm` viewports to prevent truncation at `360px`.
  - Added `max-w-none` on `<dialog>` drawers in `Navbar.jsx` and `ListingsPage.jsx`.
- Re-verified `oxlint` (`0 warnings, 0 errors`, 70ms), `vite build` (`1.46s`), and Node ESM integrity check on `sampleListings.js` / `client/public/images/` (`0` missing images, `0` invalid categories/statuses).
- Updated `TESTING.md`, `PROJECT_MEMORY.md`, `TASK_TRACKER.md`, and `CHANGELOG.md`. Phase 2 not started.

## [0.2.0-step1] — Phase 2, Step 1: Backend Foundation

### 2026-12-22 — Initial Express + Mongoose Server Scaffold
- Added root `.gitignore` ignoring `node_modules/`, `.env` / `.env.*` (keeping `!.env.example`), Firebase service-account JSONs, keys, `dist/`, and logs.
- Created `server/` using Node.js ES modules (`"type": "module"`), `server/.env.example` (`PORT`, `NODE_ENV`, `CLIENT_ORIGIN`, `MONGODB_URI` — no real credentials), and `dev`/`start`/`check` scripts.
- Installed `express`, `mongoose`, `dotenv`, and `cors` (86 packages added, 0 vulnerabilities).
- Created clean folder layout: `src/config/` (`env.js`, `cors.js`, `db.js`), `src/controllers/` (`healthController.js`), `src/middleware/` (`errorHandler.js`), `src/models/` (`.gitkeep`), `src/routes/` (`healthRoutes.js`), `src/app.js`, and `src/server.js`.
- Verified `npm --prefix server run check`, `GET /api/health` (`200`), `404` handler, strict CORS allow/deny, graceful dev startup without `MONGODB_URI`, and `git check-ignore`.
- Did **not** modify `client/` and did **not** implement Firebase auth or `User` model yet.
- Updated `PROJECT_MEMORY.md`, `DEVELOPMENT_PHASES.md`, `TASK_TRACKER.md`, `API_DOCUMENTATION.md`, `TESTING.md`, and `CHANGELOG.md`.

### 2026-12-22 — Phase 2, Step 2: Firebase Admin SDK Backend Integration
- Installed `firebase-admin` (`^14.7.0`, `0` audit vulnerabilities) in `server/`. *(Engine advisory noted for `@firebase/util@1.15.4` on Node `v22.18.0`; tests pass.)*
- Updated `server/.env.example` with `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and `FIREBASE_PRIVATE_KEY` (names only, no credentials).
- Updated `server/src/config/env.js` with `normalizePrivateKey()` (handles quotes and `\n` escapes) and `isFirebaseConfigured()`.
- Added `server/src/config/firebaseAdmin.js` with lazy singleton Admin SDK init, safe `503 AUTH_NOT_CONFIGURED` when env vars are missing, and `verifyFirebaseIdToken(token, { checkRevoked: true })`.
- Added `server/src/middleware/auth.js` with `extractBearerToken()`, `createVerifyFirebaseToken()`, and `verifyFirebaseToken` (maps expired/revoked/invalid tokens to `401` and attaches only verified `req.firebaseUser` fields — never trusts client/token `role`).
- Wired optional startup init (`initializeFirebaseAdmin()`) in `server/src/server.js`.
- Added `server/tests/authMiddleware.test.js` (`node --test`: **14/14 passed**) and updated `server/package.json` scripts (`check`, `test`).
- Did **not** touch `client/` or implement `User` model / login / register UI yet.
- Updated `PROJECT_MEMORY.md`, `DEVELOPMENT_PHASES.md`, `TASK_TRACKER.md`, `TESTING.md`, `SECURITY.md`, and `CHANGELOG.md`.

### 2026-12-23 — Phase 2, Step 3: User Model, RBAC & User Profile APIs
- Added `server/src/models/User.js` (Mongoose schema matching `DATABASE_SCHEMA.md`: `firebaseUid`, `email`, `fullName`, `phone`, `role` [`renter`/`owner`/`admin`], `city`, `avatarUrl`, `status` [`active`/`suspended`], indexes, `serializeUser`). Removed unused `models/.gitkeep`.
- Added `server/src/utils/userValidation.js` with strict field whitelisting and rejection of `role`/`status`/`firebaseUid`/`email`/unknown fields and NoSQL operator objects.
- Added `server/src/middleware/authorization.js` (`createAttachUser`, `attachUser`, `authenticate`, `requireRole`) enforcing MongoDB profile existence (`404`), suspended-account blocking (`403 ACCOUNT_SUSPENDED`), and role checks (`403 FORBIDDEN`).
- Added `server/src/controllers/userController.js` and `server/src/routes/userRoutes.js` (`POST /api/users/sync`, `GET /api/users/me`, `PATCH /api/users/me`), mounted `/api/users` in `server/src/app.js`, and added Mongoose `ValidationError`/`11000` handling in `errorHandler.js`.
- Added `server/tests/userApi.test.js` (`npm --prefix server test`: **24/24 passed**), updated `check` script in `server/package.json`, and verified unauthenticated `401` on real `app.js`.
- Did **not** modify `client/` or implement frontend login/register yet.
- Updated `PROJECT_MEMORY.md`, `TASK_TRACKER.md`, `API_DOCUMENTATION.md`, `DATABASE_SCHEMA.md`, `TESTING.md`, and `CHANGELOG.md`.

### 2026-12-23 — Phase 2, Step 4: Frontend Firebase Authentication
- Installed `firebase` in `client/` (`126` packages added, `0` vulnerabilities). *(Engine advisory noted for `@firebase/*` on Node `v22.18.0`; lint and build pass cleanly.)*
- Added `client/.env.example` (`VITE_API_BASE_URL` + `VITE_FIREBASE_*` names only, no secrets).
- Added `client/src/services/firebase.js` (safe lazy init + error-code mapper), `client/src/services/api.js` (Bearer ID token fetch wrapper for `/api/users/sync`, `/api/users/me` GET/PATCH), and `client/src/utils/authValidation.js`.
- Added `client/src/context/AuthContext.js` and `AuthProvider.jsx` (email/password register, login, logout, persistent `browserLocalPersistence`, `onAuthStateChanged` observer race guard, suspended-account sign-out, `/onboarding` recovery, `updateProfile`, `refreshProfile`).
- Added `LoadingScreen`, `ProtectedRoute`, `RoleRoute`, `AuthCardLayout`, `LoginPage` (`/login`), `RegisterPage` (`/register` with `renter`/`owner` role selection), `OnboardingPage` (`/onboarding`), and `ProfilePage` (`/profile`).
- Wired `AuthProvider` in `main.jsx`, auth routes & titles in `App.jsx`, auth-aware desktop/mobile controls in `Navbar.jsx`, and updated preview notice in `Footer.jsx`. Existing homepage/listings search & filter flows untouched.
- Verified `oxlint` (`0` warnings, `0` errors across 34 files), `vite build` (`2.07s`), and `authValidation.js` (15 assertions). Live E2E auth testing awaits `client/.env`.
- Updated `PROJECT_MEMORY.md`, `DEVELOPMENT_PHASES.md`, `TASK_TRACKER.md`, `TESTING.md`, `CHANGELOG.md`, and `client/README.md`.
