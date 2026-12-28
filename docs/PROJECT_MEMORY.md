# RoomDekho — Project Memory

**Last Updated:** 2026-12-26  
**Current Phase:** Phase 7 — In Progress (Steps 1–3 Complete, Step 4 Pre-Push Audit Done; Ready for Commit, Push & Render/Vercel Deploy)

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
- **Backend (`server/` — Phases 2–3):** **Node.js (ES modules, `"type": "module"`) + Express (`express`), Mongoose (`mongoose`), `firebase-admin` (`^14.7.0`), `cloudinary`, `multer`, `dotenv`, `cors`**, built-in `node:test`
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
│   │   │   ├── admin/ (AdminListingsTab, AdminReportsTab, AdminUsersTab)
│   │   │   ├── auth/ (AuthCardLayout, LoadingScreen, ProtectedRoute, RoleRoute)
│   │   │   ├── common/ (Badge, Button, ConfirmDialog, EmptyState, NoticeDialog, SkeletonCard)
│   │   │   ├── enquiries/ (EnquiryForm)
│   │   │   ├── layout/ (Navbar, Footer, Layout)
│   │   │   ├── listings/ (CategoryCard, FavoriteButton, ListingCard, ListingPreviewDialog, SearchBar)
│   │   │   ├── owner/ (ListingForm, ListingImagePicker, OwnerEnquiriesSection)
│   │   │   └── reports/ (ReportDialog)
│   │   ├── context/ (AuthContext, AuthProvider, FavoritesContext, FavoritesProvider, MessagesContext, MessagesProvider, PreviewUIContext)
│   │   ├── data/sampleListings.js (9 placeholder listings, IS_PLACEHOLDER_DATA = true)
│   │   ├── pages/ (AdminDashboardPage, CreateListingPage, EditListingPage, FavoritesPage, HomePage, ListingDetailPage, ListingsPage, LoginPage, MessagesPage, MyEnquiriesPage, NotFoundPage, OnboardingPage, OwnerDashboardPage, ProfilePage, RegisterPage)
│   │   ├── services/ (api.js, firebase.js, socket.js)
│   │   ├── utils/ (authValidation.js, enquiryValidation.js, favoriteValidation.js, format.js, listingValidation.js, messageValidation.js)
│   │   ├── App.jsx
│   │   ├── index.css (Tailwind v4 @theme design tokens)
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   ├── README.md
│   └── vite.config.js
├── server/
│   ├── .env.example (PORT, NODE_ENV, CLIENT_ORIGIN, MONGODB_URI, FIREBASE_*, CLOUDINARY_* — no secrets)
│   ├── package.json (ESM, dev/start/check/test scripts)
│   ├── src/
│   │   ├── config/ (cloudinary.js, cors.js, db.js, env.js, firebaseAdmin.js)
│   │   ├── controllers/ (adminController.js, enquiryController.js, favoriteController.js, healthController.js, listingController.js, messageController.js, reportController.js, userController.js)
│   │   ├── middleware/ (auth.js, authorization.js, errorHandler.js, rateLimit.js, upload.js)
│   │   ├── models/ (Enquiry.js, Favorite.js, Listing.js, Message.js, Report.js, User.js)
│   │   ├── routes/ (adminRoutes.js, enquiryRoutes.js, favoriteRoutes.js, healthRoutes.js, listingRoutes.js, messageRoutes.js, reportRoutes.js, userRoutes.js)
│   │   ├── scripts/ (promoteAdmin.js — CLI admin promotion, seedDemoListings.js — idempotent demo listing seeder/cleaner)
│   │   ├── services/ (cloudinaryService.js, messageService.js)
│   │   ├── socket/ (socketServer.js)
│   │   ├── utils/ (adminValidation.js, enquiryValidation.js, listingValidation.js, messageValidation.js, reportValidation.js, userValidation.js)
│   │   ├── app.js
│   │   └── server.js
│   └── tests/ (adminApi.test.js, authMiddleware.test.js, enquiryApi.test.js, favoriteApi.test.js, listingApi.test.js, listingImages.test.js, messaging.test.js, reportApi.test.js, securityHardening.test.js, userApi.test.js)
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
- **Phase 3, Step 1 (Backend Room Listing Management):** Implemented — Mongoose `Listing` model (`models/Listing.js`, categories `room`/`pg`/`flat`/`apartment`, manual `availabilityStatus`, admin-only `moderationStatus`, optional GeoJSON coordinates, indexes, `serializeListing`), strict validation & query parser (`utils/listingValidation.js`), `listingController.js` & `listingRoutes.js` (`GET /api/listings`, `GET /api/listings/mine`, `GET /api/listings/:id`, `POST /api/listings`, `PATCH /api/listings/:id`, `PATCH /api/listings/:id/availability`, `DELETE /api/listings/:id` with strict owner-only enforcement), `CastError` mapping in `errorHandler.js`, mounted in `app.js`, and tests in `server/tests/listingApi.test.js` (`node --test`: **36/36 passed** across all suites, 0 warnings). Real `app.js` unauthenticated probes returned `401` on protected routes and `400` on invalid `:id`. *Image uploads/Cloudinary intentionally deferred to the next step.*
- **Phase 3, Step 2 (Frontend Listing Management):** Implemented — `services/api.js` listing helpers (`fetchMyListings`, `fetchListingById`, `createListing`, `updateListing`, `updateListingAvailability`, `deleteListing`), `utils/listingValidation.js` (`12/12` assertions passed), `components/common/ConfirmDialog.jsx`, `components/owner/ListingForm.jsx` (shared create/edit form with placeholder image preview, facilities chip selector, manual availability control), `OwnerDashboardPage` (`/owner/dashboard` with KPIs, availability dropdown, delete confirmation), `CreateListingPage` (`/owner/listings/new`), `EditListingPage` (`/owner/listings/:id/edit`), owner-protected routes via `ProtectedRoute` + `RoleRoute allowedRoles={['owner']}`, and role-aware `Navbar` / `HomePage` CTAs. `oxlint` (**0 warnings, 0 errors**, 40 files) and `vite build` (**passed**, `1.77s`). *Cloudinary image uploads intentionally deferred.*
- **Phase 3, Step 3 (Cloudinary Listing Image Integration — Backend):** Implemented — `cloudinary` & `multer` installed (`0` audit vulnerabilities), `server/.env.example` & `config/env.js` updated with `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` (server-only, 0 references in `client/`), `config/cloudinary.js`, `services/cloudinaryService.js` (`uploadImageBuffer`, `deleteImage`, `deleteImages`), `middleware/upload.js` (`memoryStorage`, JPEG/PNG/WebP allowlist, `5 MB` max, `8` images max, magic-byte validation), `requireListingOwner` pre-upload ownership guard, `POST /api/listings/:id/images` (multi-image upload + MongoDB `$push` + rollback cleanup on DB error), `DELETE /api/listings/:id/images` (ownership + listing-scoped `publicId` check, rejects URLs), and automatic Cloudinary asset cleanup in `DELETE /api/listings/:id`. `server/tests/listingImages.test.js` (`node --test`: **45/45 passed** across all 12 suites, 0 warnings). Real `app.js` unauthenticated probes returned `401`.
- **Phase 3, Step 4 (Frontend Multi-Image Upload & Display):** Implemented — `services/api.js` (`FormData` support + `uploadListingImages` + `removeListingImage`), `utils/listingValidation.js` (`validateSelectedImages`, `getListingImageUrls`, `10/10` assertions), `components/owner/ListingImagePicker.jsx` (multi-select JPEG/PNG/WebP, `<=5 MB`, `<=8` total, local `objectURL` previews with cleanup, remove pending/uploaded photos), wired into `ListingForm`, `CreateListingPage` (retries cleanly via Edit if upload fails after listing creation), and `EditListingPage` (delete uploaded photos via `DELETE /api/listings/:id/images`). Updated `OwnerDashboardPage`, `ListingCard`, and `ListingPreviewDialog` (multi-image gallery + thumbnails) to render Cloudinary `images[]` with fallback to sample/placeholder photos. `oxlint` (**0 warnings, 0 errors**, 41 files) and `vite build` (`1.90s`). *Standalone `/listings/:id` detail page arrives in Phase 4.*
- **Phase 4, Task 1 (Standalone Listing Detail Page):** Implemented — `pages/ListingDetailPage.jsx` registered at `/listings/:id` in `App.jsx` (`resolvePageTitle` updated), fetches live listing via `fetchListingById(id)` (`GET /api/listings/:id`), multi-photo gallery (prev/next arrows, counter, clickable thumbnail strip, native `<dialog>` full-size lightbox, placeholder fallback), title, INR rent/deposit, category badge, manual availability status badge & description, location (`locality`, `city`, optional `address`), description, facilities grid, public owner summary (no private email/phone), loading/not-found/error-with-retry states, and responsive 2-column sticky summary layout. Added `"View public page"` link on active cards in `OwnerDashboardPage.jsx`. `oxlint` (**0 warnings, 0 errors**, 42 files) and `vite build` (**passed**, `3.08s`). *Favourites and enquiries intentionally deferred.*
- **Phase 4, Task 2 (Live Listing Discovery):** Implemented — `services/api.js` (`fetchListings`), `ListingsPage.jsx` connected directly to live `GET /api/listings` (replaced `sampleListings.js` on `/listings`; `HomePage.jsx` sample cards preserved cleanly until homepage live swap if requested), URL-synced search (`q`), `city`, `locality`, `category`, `minRent`/`maxRent` (with inline validation), `facilities` multi-select (`$all`), `availability`, `sort` (`newest`, `price_asc`, `price_desc`), pagination (`limit=9`, resets to page `1` on filter/sort change), 200ms fetch debounce + cancellation guard, active filter chips, skeleton loading, empty, error & retry states. `ListingCard.jsx` supports both live API shape and HomePage sample shape and links every live listing card to `/listings/:id`. Verified `server` `check` & `test` (**45/45**), `client` `oxlint` (**0/0**, 42 files), and `vite build` (`2.72s`).
- **Demo Discovery Seed Data (`server/src/scripts/seedDemoListings.js`):** Implemented & seeded — 15 realistic demo listings tagged with `[RD-DEMO-SEED: RD-DEMO-01]`..`15` in `description` (5 each in Indore, Bhopal, Ujjain; categories `room`/`pg`/`flat`/`apartment`; rents ₹3,200–₹14,800; facilities incl. `wifi`, `ac`, `parking`, `furnished`, `kitchen`, `laundry`; statuses 11 `available`, 2 `occupied`, 2 `paused`; `images: []` so placeholder photos render safely with no Cloudinary side effects). Dynamically linked to existing active MongoDB `owner` account(s) without modifying real listings or users. Re-run verified idempotent (`Inserted: 0, Skipped: 15`). Probed real `app.js` `GET /api/listings` against MongoDB Atlas (`total: 16`, 2 pages at `limit=9`, all filter/sort checks returned `200`). Cleanup via `npm --prefix server run seed:demo:clean`.
- **External services:** MongoDB Atlas, Firebase Admin SDK, and Cloudinary env vars (`10` total) are present locally in `server/.env`; `client/.env` exists locally (never read or committed).
- **Phase 4, Task 3 (Favourites — Full Stack):** Implemented — Mongoose `Favorite` model (`server/src/models/Favorite.js`, unique compound `{ userId: 1, listingId: 1 }` index, safe `serializeFavorite` hiding private owner PII and handling deleted/hidden listings), renter-only APIs (`favoriteController.js`, `favoriteRoutes.js` mounted at `/api/favorites`: `GET /ids`, `GET /`, `POST /:listingId`, `DELETE /:listingId` with `401`/`403` guards, `409` duplicate & `11000` race handling, per-user isolation, and safe removal of deleted listings), `FavoritesContext`/`FavoritesProvider`, `FavoriteButton` (on `ListingCard` and `ListingDetailPage` — redirects guests to `/login`, warns non-renters, handles sample cards safely), renter-protected `/favorites` page (`FavoritesPage.jsx` with unavailable/removed listing cards + removal, pagination, loading/empty/error states), and renter `Saved` count link in `Navbar.jsx`. Verified `server` `check` & `test` (**51/51**), real `app.js` `401` probes, `favoriteValidation` (**12/12**), `oxlint` (**0/0**, 47 files), and `vite build` (`4.34s`).
- **Phase 5, Task 1 (Enquiry System — Full Stack):** Implemented — Mongoose `Enquiry` model (`server/src/models/Enquiry.js`, statuses `pending`/`responded`/`closed`, partial unique index preventing duplicate active `pending`/`responded` enquiries per renter+listing, never modifies `Listing.availabilityStatus`), `enquiryValidation.js`, `enquiryController.js`, and `enquiryRoutes.js` mounted at `/api/enquiries` (`POST /` renter-only, `GET /sent` renter-only, `GET /received` owner-only with counts, `PATCH /:id/status` listing-owner-only), `enquiryApi.test.js` (`57/57` total backend tests), `EnquiryForm` on `ListingDetailPage`, renter-protected `MyEnquiriesPage` (`/enquiries`), `OwnerEnquiriesSection` inside `OwnerDashboardPage`, and renter `Enquiries` link in `Navbar.jsx`. Verified `server` `check` & `test` (**57/57**), real `app.js` `401` probes, `enquiryValidation` (**10/10**), `oxlint` (**0/0**, 51 files), and `vite build` (`2.08s`).
- **Phase 5, Task 2 (Real-Time Messaging via Socket.IO — Full Stack):** Implemented — uses each existing `Enquiry` as its conversation thread (no duplicate `Conversation` collection). Installed `socket.io` (`server/`) and `socket.io-client` (`client/`, `0` vulnerabilities). Added Mongoose `Message` model (`models/Message.js`, linked to `enquiryId`/`senderId`/`recipientId`, unique partial `clientMessageId` dedup index, `readAt`), `messageValidation.js`, shared `messageService.js` (participant checks, server-derived sender/recipient, closed-enquiry blocking, persist-before-broadcast, read receipts, unread count), REST APIs (`messageController.js`, `messageRoutes.js` mounted at `/api/messages`), and authenticated Socket.IO server (`socket/socketServer.js` with Firebase Admin handshake auth, MongoDB role/suspension checks, room `enquiry:<id>` & personal `user:<id>` rooms, `conversation:join`/`leave`/`read`, `message:send`, `message:new`, `conversation:updated`, `messages:read`). Frontend adds `client/.env.example` `VITE_SOCKET_URL`, `services/socket.js`, `MessagesContext`/`MessagesProvider`, `messageValidation.js` (`7/7`), responsive two-pane `MessagesPage` (`/messages` & `/messages/:enquiryId`), REST fallback when disconnected, closed-thread read-only lock banner, live unread badge & `Messages` link in `Navbar.jsx`, and thread links in `MyEnquiriesPage` & `OwnerEnquiriesSection`. Verified `server` `check` & `test` (**64/64**), real `app.js` `401` probes, `oxlint` (**0/0**, 56 files), and `vite build` (`1.63s`).
- **Phase 6, Step 1 (Security Hardening):** Implemented — installed `helmet` and `express-rate-limit` (`0` audit vulnerabilities) in `server/`. Added `middleware/rateLimit.js` (draft-7 `RateLimit` headers, JSON `429` envelope matching `errorHandler.js`, `generalApiLimiter` 300/15m skipping `/api/health`, plus stricter `authSyncLimiter` 20/15m, `listingWriteLimiter` 30/15m, `enquiryWriteLimiter` 15/15m, `messageWriteLimiter` 30/1m). Configured `app.set('trust proxy', 1)` in production for Render and `helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } })` before CORS/parsers in `app.js`. Added `tests/securityHardening.test.js` (`69/69` total backend tests passed across 21 suites).
- **Phase 6, Step 2 (Reporting System):** Implemented — Mongoose `Report` model (`models/Report.js`, `targetType` `listing`/`user`, 6 reasons, statuses `open`/`reviewed`/`resolved`/`dismissed`, partial unique index preventing duplicate `open` reports), `reportValidation.js`, `reportController.js`, `reportRoutes.js` mounted at `/api/reports` (`POST /` with `reportWriteLimiter` 10/15m + `authenticate`, target existence checks, self-report blocking, duplicate `409` + race `11000`), `reportApi.test.js` (`73/73` total backend tests), `ReportDialog.jsx`, `submitReport()` in `api.js`, and `"Report this listing"` action on `ListingDetailPage.jsx`. Verified `oxlint` (`0/0`, 57 files) and `vite build` (`2.36s`).
- **Phase 6, Step 3 (Admin Backend APIs & CLI Promotion Script):** Implemented — `adminValidation.js`, `adminController.js` (`serializeAdminUser` explicitly omits `firebaseUid`), and `adminRoutes.js` mounted at `/api/admin` (`authenticate` + `requireRole('admin')`): `GET /stats`, `GET /users`, `PATCH /users/:id/status` (blocks self-suspension `400` & suspending other admins `403`; immediately disconnects live Socket.IO rooms via `io.in('user:<id>').disconnectSockets(true)`), `GET /listings`, `PATCH /listings/:id/moderation`, `DELETE /listings/:id` (with Cloudinary `deleteImages` cleanup), `GET /reports` (safe target summaries), `PATCH /reports/:id` (`reviewed`/`resolved`/`dismissed` + `resolvedBy`). Added local-only CLI script `server/src/scripts/promoteAdmin.js` (`npm --prefix server run admin:promote -- --email <email>`). Added `tests/adminApi.test.js` (`77/77` total backend tests passed across 25 suites) and probed `401` on all 8 real `app.js` admin routes.
- **Phase 6, Step 4 (Frontend Admin Dashboard UI):** Implemented — added 8 admin helpers in `client/src/services/api.js`, `AdminUsersTab.jsx` (search, role/status filters, pagination, `ConfirmDialog` suspend/reactivate, protected self/admin rows), `AdminListingsTab.jsx` (all listings incl. hidden/removed, search/filters, moderation status + note editor, permanent delete with `ConfirmDialog` + Cloudinary cleanup summary), `AdminReportsTab.jsx` (status/target filters, pagination, target/reporter context, review/resolve/dismiss + admin notes), and `AdminDashboardPage.jsx` (`/admin`, `ProtectedRoute` + `RoleRoute allowedRoles={['admin']}`, live KPIs from `GET /api/admin/stats`). Added `Admin` link to `Navbar.jsx` strictly for `role === 'admin'`. Verified `oxlint` (**0/0**, 61 files) and `vite build` (`1.95s`).
- **Phase 7, Steps 1–3 (Deployment Readiness):** Completed — backend production config fixes (`parseClientOrigins` trailing-slash normalization + fail-fast missing `CLIENT_ORIGIN` in prod, `errorHandler.js` `400 INVALID_JSON` / `413 PAYLOAD_TOO_LARGE`; `80/80` tests passed across `26` suites), `client/vercel.json` SPA rewrite + production guards in `api.js` (`resolveApiBaseUrl`) & `socket.js` (`resolveSocketUrl`), stale Phase 1/5 UI copy cleaned in `Navbar`, `Footer`, `ListingDetailPage`, `ListingPreviewDialog`, and `NotFoundPage`, and `README.md`, `client/README.md`, and `docs/DEPLOYMENT.md` updated.
- **Not implemented yet:** Optional phone contact (`tel:`) action, live browser E2E smoke test, Git commit/push of Phases 3–7, and live Render + Vercel deployment.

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
- `2026-12-28`: Completed **Frontend User-Facing Copy Audit & Cleanup** — removed/replaced all dev phase labels, MVP/preview/sample notices, tech-stack text, env-file errors, and internal wording across 21 files in `client/src/` (preserving validation, enquiry rules, and prod guards). Verified scan (`0` remaining user-visible hits), `oxlint` **0/0** (61 files), and `vite build` `2.05s`. *(Note: `HomePage.jsx` still displays static featured cards from `client/src/data/sampleListings.js`.)*
- Previously (`2026-12-26`): Implemented **Enquiry Status Workflow Improvements** (`server` **83/83**, 26 suites, `oxlint` **0/0**, `vite build` `2.42s`).
- Previously (`2026-12-26`): Pushed commit `be56743` and duplicate `Enquiry` index fix `3b8ad41` to GitHub (`origin/main`).

## 9. Exact Next Recommended Task
- Review `git status`, commit and push Phases 3–7 cleanly to GitHub (confirming zero `.env` or credential files staged), then deploy `server/` to **Render** and `client/` to **Vercel** following [`docs/DEPLOYMENT.md`](./DEPLOYMENT.md) and execute live smoke tests.

## 10. Non-Negotiable Reminders for Future Sessions
- Work **one phase at a time**; verify each phase before advancing.
- Do not claim features are done because UI exists — distinguish planned, implemented, tested, and deployed.
- Never write secrets into docs or code; never record unexecuted tests as passed.
- Update relevant docs + `PROJECT_MEMORY.md` + `TASK_TRACKER.md` + `CHANGELOG.md` after every meaningful task/phase.
