# RoomDekho — Task Tracker

**Last Updated:** 2026-12-26  
**Current Status:** Phase 6 Complete & Verified. Phase 7 Steps 1–4 completed; preparing clean release commit (push & Render/Vercel deployment pending).

---

## Completed Tasks
- [x] Inspect workspace directory contents and toolchain versions (`Node v22.18.0`, `npm 10.9.3`, `Git 2.50.1.windows.1`) — *Verified 2026-12-19*
- [x] Identify parent Git repository root and note untracked reference files in `../` — *Verified 2026-12-19*
- [x] Create `docs/` directory structure (14 Markdown files) — *Verified 2026-12-19*
- [x] Create `README.md` and `AGENTS.md` — *Verified 2026-12-19*
- [x] Write initial `PRD.md`, `PROJECT_ARCHITECTURE.md`, `SYSTEM_DESIGN.md`, `UI_UX_DESIGN.md` — *Verified 2026-12-19*
- [x] Write initial `DATABASE_SCHEMA.md`, `API_DOCUMENTATION.md`, `DEVELOPMENT_PHASES.md`, `SECURITY.md`, `DEPLOYMENT.md`, `TESTING.md` — *Verified 2026-12-19*
- [x] Write initial `PROJECT_MEMORY.md`, `DECISIONS.md`, `CHANGELOG.md` — *Verified 2026-12-19*
- [x] Normalize repository root to `c:\Users\Lenovo\Desktop\RoomDekho`, move all 16 docs to root, preserve `.git`, and archive `final room dekho.docx`/`.pdf` in `docs/reference/` — *Verified 2026-12-19*
- [x] Scaffold `client/` with React 19 + Vite 8 — *Verified 2026-12-19*
- [x] Configure Tailwind CSS v4 (`@tailwindcss/vite`) and design tokens from `docs/UI_UX_DESIGN.md` — *Verified 2026-12-19*
- [x] Install `react-router-dom` and `lucide-react` (`0` audit vulnerabilities) — *Verified 2026-12-19*
- [x] Build reusable components (`Button`, `Badge`, `SearchBar`, `CategoryCard`, `ListingCard`, `ListingPreviewDialog`, `NoticeDialog`, `SkeletonCard`, `EmptyState`, `Navbar`, `Footer`, `Layout`) — *Verified 2026-12-19*
- [x] Build `HomePage` (`/`), `ListingsPage` (`/listings` with URL-synced sample filters & mobile drawer), and `NotFoundPage` (`*`) — *Verified 2026-12-19*
- [x] Add 5 locally generated sample interior photos in `client/public/images/` and wire `sampleListings.js` (clearly labeled placeholder data) — *Verified 2026-12-19*
- [x] Run static/CSS/data audit (`sampleListings.js` assets & filter math, Tailwind v4 class ordering) and fix discovered defects (`Button` `inverted` variant, `360px` hero badge/overlay layout, drawer `max-w-none`) — *Verified 2026-12-19*
- [x] Re-run `oxlint` (`0` warnings, `0` errors) and `vite build` (`dist/` built cleanly in `1.46s`) — *Verified 2026-12-19*
- [x] Update documentation & memory files for Phase 1 verification status — *Verified 2026-12-19*
- [x] Phase 2, Step 1: Create root `.gitignore` protecting `.env`, `node_modules/`, and service-account JSONs — *Verified 2026-12-22*
- [x] Phase 2, Step 1: Scaffold ES-module `server/` (`config`, `controllers`, `middleware`, `models`, `routes`, `app.js`, `server.js`, `.env.example`, `dev`/`start`/`check` scripts) — *Verified 2026-12-22*
- [x] Phase 2, Step 1: Install `express`, `mongoose`, `dotenv`, `cors` (`0` audit vulnerabilities) — *Verified 2026-12-22*
- [x] Phase 2, Step 1: Verify `GET /api/health`, `404` handler, CORS allow/deny, syntax checks, graceful dev startup without `MONGODB_URI`, and `git check-ignore` — *Verified 2026-12-22*
- [x] MongoDB Atlas live connection configured locally in `server/.env` — *Confirmed by user 2026-12-22*
- [x] Phase 2, Step 2: Install `firebase-admin` (`^14.7.0`, `0` audit vulnerabilities) in `server/` — *Verified 2026-12-22*
- [x] Phase 2, Step 2: Add `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` to `server/.env.example` & `config/env.js` (`normalizePrivateKey`, `isFirebaseConfigured`) — *Verified 2026-12-22*
- [x] Phase 2, Step 2: Create `config/firebaseAdmin.js` & `middleware/auth.js` (`verifyFirebaseToken`, `extractBearerToken`, `createVerifyFirebaseToken`) and hook startup init in `server.js` — *Verified 2026-12-22*
- [x] Phase 2, Step 2: Add `server/tests/authMiddleware.test.js` (`npm --prefix server test`: **14/14 passed**) and pass `npm --prefix server run check` — *Verified 2026-12-22*
- [x] Firebase Admin SDK credentials added locally in `server/.env` & connected — *Confirmed by user 2026-12-23*
- [x] Phase 2, Step 3: Create Mongoose `User` model (`server/src/models/User.js`, roles `renter`/`owner`/`admin`, status `active`/`suspended`, `serializeUser`) — *Verified 2026-12-23*
- [x] Phase 2, Step 3: Create `attachUser`, `authenticate`, `requireRole` & suspended-account checks (`server/src/middleware/authorization.js`) — *Verified 2026-12-23*
- [x] Phase 2, Step 3: Create `POST /api/users/sync`, `GET /api/users/me`, `PATCH /api/users/me` with strict field whitelisting (`userValidation.js`, `userController.js`, `userRoutes.js`) & mount in `app.js` — *Verified 2026-12-23*
- [x] Phase 2, Step 3: Add `server/tests/userApi.test.js` (`npm --prefix server test`: **24/24 passed**), pass `check`, and verify unauthenticated `401` on real `app.js` — *Verified 2026-12-23*
- [x] Phase 2, Step 4: Install `firebase` in `client/` (`0` audit vulnerabilities) and create `client/.env.example` — *Verified 2026-12-23*
- [x] Phase 2, Step 4: Build `services/firebase.js`, `services/api.js`, `utils/authValidation.js`, `AuthContext` / `AuthProvider`, `LoadingScreen`, `ProtectedRoute`, `RoleRoute`, and `AuthCardLayout` — *Verified 2026-12-23*
- [x] Phase 2, Step 4: Build `/login`, `/register`, `/onboarding`, and `/profile` pages and integrate into `main.jsx`, `App.jsx`, `Navbar.jsx`, and `Footer.jsx` — *Verified 2026-12-23*
- [x] Phase 2, Step 4: Verify `client` `oxlint` (`0` warnings, `0` errors across 34 files), `vite build` (`2.07s`), and `authValidation` (15 assertions) — *Verified 2026-12-23*
- [x] Phase 3, Step 1: Create Mongoose `Listing` model (`server/src/models/Listing.js`, indexes, GeoJSON optional coords, `serializeListing`) — *Verified 2026-12-24*
- [x] Phase 3, Step 1: Create `listingValidation.js` (strict whitelisting, ReDoS-safe query parsing, ObjectId validation, rejects `ownerId`/`moderationStatus`/`images` tampering) — *Verified 2026-12-24*
- [x] Phase 3, Step 1: Create `listingController.js` & `listingRoutes.js` (`GET /api/listings`, `/mine`, `/:id`, `POST`, `PATCH /:id`, `PATCH /:id/availability`, `DELETE /:id`) & mount in `app.js` + `CastError` handling — *Verified 2026-12-24*
- [x] Phase 3, Step 1: Add `server/tests/listingApi.test.js` (`npm --prefix server test`: **36/36 passed**), pass `check`, and verify real `app.js` `401`/`400` responses — *Verified 2026-12-24*
- [x] Phase 3, Step 2: Add listing API helpers (`client/src/services/api.js`) and `listingValidation.js` (`12/12` assertions passed) — *Verified 2026-12-24*
- [x] Phase 3, Step 2: Build `ConfirmDialog`, `ListingForm` (with placeholder image preview), `OwnerDashboardPage`, `CreateListingPage`, and `EditListingPage` — *Verified 2026-12-24*
- [x] Phase 3, Step 2: Wire protected owner routes in `App.jsx` (`ProtectedRoute` + `RoleRoute allowedRoles={['owner']}`) and owner-aware CTAs in `Navbar.jsx` / `HomePage.jsx` — *Verified 2026-12-24*
- [x] Phase 3, Step 2: Fix 2 `oxlint` `set-state-in-effect` warnings; pass `oxlint` (`0` warnings, `0` errors across 40 files) & `vite build` (`1.77s`) — *Verified 2026-12-24*
- [x] Phase 3, Step 3: Install `cloudinary` & `multer` (`0` vulnerabilities), configure `server/.env.example`, `config/env.js`, `config/cloudinary.js`, `services/cloudinaryService.js`, and `middleware/upload.js` (MIME/size/count/magic-byte checks) — *Verified 2026-12-24*
- [x] Phase 3, Step 3: Implement `POST /api/listings/:id/images`, `DELETE /api/listings/:id/images`, rollback cleanup on DB error, and automatic Cloudinary cleanup on `DELETE /api/listings/:id` — *Verified 2026-12-24*
- [x] Phase 3, Step 3: Add `server/tests/listingImages.test.js` (`45/45` passed across 12 suites), pass `server` `check`, pass `client` `build` (`2.40s`), verify `401` on real `app.js`, and confirm `0` Cloudinary refs in `client/` — *Verified 2026-12-24*
- [x] Phase 3, Step 4: Implement frontend multi-image selection, preview/remove (`ListingImagePicker`), Cloudinary upload/remove API wiring (`api.js`, `CreateListingPage`, `EditListingPage`), and gallery/cover display in `OwnerDashboardPage`, `ListingCard`, and `ListingPreviewDialog` — *Verified 2026-12-24*
- [x] Phase 3, Step 4: Pass `client` `oxlint` (`0/0`, 41 files), `vite build` (`1.90s`), and image helper checks (`10/10` assertions) — *Verified 2026-12-24*
- [x] Phase 4, Task 1: Build standalone `ListingDetailPage` (`/listings/:id`) with live `fetchListingById`, image gallery + `<dialog>` lightbox, rent/deposit/category/availability/location/description/facilities/owner summary, loading/not-found/error states, and `"View public page"` link in `OwnerDashboardPage` — *Verified 2026-12-24*
- [x] Phase 4, Task 1: Pass `client` `oxlint` (`0/0`, 42 files) and `vite build` (`3.08s`) — *Verified 2026-12-24*
- [x] Phase 4, Task 2: Add `fetchListings()` (`api.js`), connect `ListingsPage` to live `GET /api/listings` (URL-synced `q`, `city`, `locality`, `category`, `minRent`, `maxRent`, `facilities`, `availability`, `sort`, `page`, debounce, loading/empty/error/retry states), and link live `ListingCard` items to `/listings/:id` — *Verified 2026-12-24*
- [x] Phase 4, Task 2: Pass `server` `check` & `test` (**45/45**), `client` `oxlint` (**0/0**, 42 files), and `vite build` (`2.72s`) — *Verified 2026-12-24*
- [x] Demo Seed Data: Add idempotent `server/src/scripts/seedDemoListings.js` (`seed:demo`, `:status`, `:dry-run`, `:clean`), seed 15 realistic listings across Indore/Bhopal/Ujjain linked to existing active owner ID(s), confirm duplicate prevention (`Inserted: 0, Skipped: 15`), and verify all public `GET /api/listings` filters/pagination/sorts against live MongoDB Atlas — *Verified 2026-12-25*
- [x] Phase 4, Task 3: Implement Mongoose `Favorite` model (`userId`/`listingId` unique index, safe `serializeFavorite`), renter-only `/api/favorites` APIs (`/ids`, `/`, `POST /:listingId`, `DELETE /:listingId`), `favoriteApi.test.js`, `FavoritesContext`/`FavoritesProvider`, `FavoriteButton` on `ListingCard` & `ListingDetailPage`, renter-protected `/favorites` page, `Navbar` `Saved` count link, and `favoriteValidation.js` (`12/12`) — *Verified 2026-12-25*
- [x] Phase 4, Task 3: Pass `server` `check` & `test` (**51/51**), real `app.js` `401` probes, `client` `oxlint` (**0/0**, 47 files), and `vite build` (`4.34s`) — *Verified 2026-12-25*
- [x] Phase 5, Task 1: Implement Mongoose `Enquiry` model (`pending`/`responded`/`closed`, partial unique index for active enquiries), `enquiryValidation.js`, renter/owner `/api/enquiries` APIs (`POST /`, `GET /sent`, `GET /received`, `PATCH /:id/status`), `enquiryApi.test.js`, `EnquiryForm` on `ListingDetailPage`, renter `/enquiries` page (`MyEnquiriesPage`), `OwnerEnquiriesSection` inside `OwnerDashboardPage`, `Navbar` link, and `enquiryValidation.js` (`10/10`) — *Verified 2026-12-25*
- [x] Phase 5, Task 1: Pass `server` `check` & `test` (**57/57**), real `app.js` `401` probes, `client` `oxlint` (**0/0**, 51 files), and `vite build` (`2.08s`) — *Verified 2026-12-25*
- [x] Phase 5, Task 2: Install `socket.io` / `socket.io-client` (`0` vulnerabilities); implement enquiry-linked `Message` model (dedup `clientMessageId` index), `messageValidation.js`, shared `messageService.js`, `/api/messages` REST APIs, Firebase-authenticated Socket.IO server (`socketServer.js`), `messaging.test.js`, `MessagesProvider`, `MessagesPage` (`/messages`, `/messages/:enquiryId`), `Navbar` link + live unread count, and thread links from `MyEnquiriesPage` / `OwnerEnquiriesSection` — *Verified 2026-12-25*
- [x] Phase 5, Task 2: Pass `server` `check` & `test` (**64/64**), real `app.js` `401` probes (5 routes), `messageValidation` (**7/7**), `client` `oxlint` (**0/0**, 56 files), and `vite build` (`1.63s`) — *Verified 2026-12-25*
- [x] Phase 6, Step 1: Install `helmet` & `express-rate-limit` (`0` vulnerabilities); create `server/src/middleware/rateLimit.js` (draft-7 headers, JSON `429` envelope, `generalApiLimiter` skipping `/api/health`, strict write limiters on `/api/users/sync`, `/api/listings`, `/api/listings/:id/images`, `/api/enquiries`, `/api/messages/conversations/:enquiryId/messages`); configure production `trust proxy` (`1`) and Helmet CORP `cross-origin` in `app.js`; add `server/tests/securityHardening.test.js` (`69/69` total tests) — *Verified 2026-12-25*
- [x] Phase 6, Step 2: Implement Mongoose `Report` model (`listing`/`user`, partial unique open-report index), `reportValidation.js`, `POST /api/reports` (`reportWriteLimiter` 10/15m, target validation, self-report & duplicate checks), `reportApi.test.js`, `ReportDialog.jsx`, `submitReport()` (`api.js`), and `"Report this listing"` on `ListingDetailPage.jsx`; pass `server` `check` & `test` (**73/73**), real `app.js` `401` probe, `oxlint` (**0/0**, 57 files), and `vite build` (`2.36s`) — *Verified 2026-12-25*
- [x] Phase 6, Step 3: Implement `adminValidation.js`, `adminController.js` (no `firebaseUid` exposure, self/admin suspension guards, immediate Socket.IO disconnect on suspension, Cloudinary cleanup on permanent delete, safe report target hydration), `adminRoutes.js` (`/api/admin/*`, `authenticate` + `requireRole('admin')`), CLI `promoteAdmin.js` (`npm --prefix server run admin:promote`), and `adminApi.test.js`; pass `server` `check` & `test` (**77/77**), real `app.js` `401` probes (8 routes), and `promoteAdmin` invalid-email check — *Verified 2026-12-25*
- [x] Phase 6, Step 4: Add 8 admin helpers (`client/src/services/api.js`), `AdminUsersTab.jsx`, `AdminListingsTab.jsx`, `AdminReportsTab.jsx`, `AdminDashboardPage.jsx` (`/admin`, `ProtectedRoute` + `RoleRoute allowedRoles={['admin']}`), and admin-only `Admin` link in `Navbar.jsx`; pass `client` `oxlint` (**0/0**, 61 files) and `vite build` (`1.95s`) — *Verified 2026-12-25*
- [x] Phase 6 Final Verification: Pass `server` `check` (55 JS files) & `test` (**25 suites, 77/77 passed, 0 failed**), `client` `oxlint` (**0/0**, 61 files), `vite build` (`2.21s`), test-suite coverage audit (`10` test files, zero missing backend modules), and recursive `client/src` + `.env.example` secret hygiene check (`0` secrets in client; no `.env` files tracked in `git status`) — *Verified 2026-12-25*
- [x] Phase 7, Step 1: Fix backend production config (`parseClientOrigins` trailing-slash normalization + fail-fast missing `CLIENT_ORIGIN` in prod, `errorHandler.js` `400 INVALID_JSON` / `413 PAYLOAD_TOO_LARGE`); pass `server` `check` (55 files) & `test` (**26 suites, 80/80 passed, 0 failed**) — *Verified 2026-12-26*
- [x] Phase 7, Step 2: Create `client/vercel.json` SPA rewrite, add production guards in `api.js` (`resolveApiBaseUrl`) & `socket.js` (`resolveSocketUrl`); verify `vercel.json`, guard assertions (`7/7`), `oxlint` (**0/0**, 61 files), and `vite build` (`2.12s`) — *Verified 2026-12-26*
- [x] Phase 7, Step 3: Clean stale Phase 1/5 copy in `Navbar`, `Footer`, `ListingDetailPage`, `ListingPreviewDialog`, `NotFoundPage` (`0` remaining matches); rewrite `README.md`, `client/README.md`, `docs/DEPLOYMENT.md`; pass `oxlint` (**0/0**, 61 files) and `vite build` (`1.48s`) — *Verified 2026-12-26*
- [x] Phase 7, Step 4: Complete final Git & security pre-push audit (`0` blockers, `0` tracked `.env`/secrets, `.gitignore` verified, `0` stray debug logs, `100%` env var name alignment) — *Verified 2026-12-26*
- [x] Enquiry Status Workflow Improvements: Auto `pending` → `responded` on first owner chat reply (REST & Socket.IO via `persistMessage`), transition guards & immutable `closed` enquiries (`409` on invalid/closed/race/`11000`), real-time `enquiry:statusUpdated` Socket.IO event, live updates in `OwnerEnquiriesSection`, `MyEnquiriesPage`, and `MessagesPage` (`ConfirmDialog` before close); pass `server` `check` & `test` (**26 suites, 83/83 passed**), `enquiryValidation` (**3/3**), `oxlint` (**0/0**, 61 files), and `vite build` (`2.42s`) — *Verified 2026-12-26*
- [x] Frontend User-Facing Copy Audit & Cleanup: Audited all 61 `client/src/` files & `index.html`; removed/replaced dev phase labels, MVP/preview/sample notices, tech-stack text, `.env` instructions, and internal terms across 21 files; verified scan (`0` remaining user-visible dev/tech strings), `oxlint` (**0/0**, 61 files), and `vite build` (`2.05s`) — *Verified 2026-12-28*

## In-Progress Tasks
- [ ] *Phase 1 live browser verification pending — Chrome remote debugging (`DevToolsActivePort`) not enabled on this machine.*

## Pending Tasks

### Phase 1: Remaining Verification
- [ ] Run live browser checks (`360px`, `768px`, `1280px` overflow/layout, console errors, nav/filter drawers, search/sort/reset, preview & notice dialogs, 404 route)

### Phase 2: Remaining Live Verification
- [ ] User creates `client/.env` from `client/.env.example` with Firebase Web App keys (`VITE_FIREBASE_*`)
- [ ] Run live end-to-end tests: register (`renter`/`owner`), login, reload persistence, `/profile` edit (`PATCH /api/users/me`), logout, and `401`/`403` checks

### Phase 3: Express Backend, MongoDB Integration & Room Listing CRUD
- [ ] Add optional HTML5 Geolocation API button to `ListingForm`
- [ ] Verify live Cloudinary upload/delete round-trip and MongoDB CRUD in browser

### Phase 4: Discovery, Search, Filtering, Sorting, Room Details & Favourites
- [ ] Verify live guest browsing/filtering/pagination on `/listings` + `/listings/:id` and logged-in favourite persistence on `/favorites` in browser

### Phase 5: Enquiries, Owner Management, Phone Contact & Real-Time Messaging
- [ ] Add authenticated owner phone contact (`tel:`) action
- [ ] Verify live two-user browser E2E enquiry + Socket.IO chat delivery, read receipts, reconnects, and closed-enquiry lock

### Phase 6: Admin Dashboard, Reports, Moderation & Security
- [ ] Run live browser E2E check of `/admin` (stats, user suspend/reactivate, listing moderation/delete, report resolution, and non-admin access restriction)
- [ ] Verify Git history secret scan before deployment (remaining item in `docs/SECURITY.md`)

### Phase 7: Testing, Bug Fixing, Docs Completion & Deployment
- [x] Step 1: Backend production config fixes (`CLIENT_ORIGIN` normalization/guard + `400`/`413` JSON errors)
- [x] Step 2: Vercel SPA rewrite (`client/vercel.json`) & frontend prod env guards
- [x] Step 3: Clean stale Phase 1/5 UI copy and update `README.md`, `client/README.md`, `DEPLOYMENT.md`
- [x] Step 4: Final Git and security pre-push audit
- [ ] Commit & push Phases 3–7 cleanly to GitHub (zero `.env`/secrets)
- [ ] Deploy backend to Render and frontend to Vercel; configure `CLIENT_ORIGIN` & Firebase Authorized Domains
- [ ] Smoke-test live deployment and finalize all documentation

## Blocked Tasks
- [ ] **External service credentials** — Firebase client SDK (`VITE_FIREBASE_*` in `client/.env`), Cloudinary, Vercel, and Render needed in upcoming steps/phases. *(MongoDB Atlas & Firebase Admin SDK connected locally.)*

## Verification Status Summary
| Area | Status |
| --- | --- |
| Documentation structure (16 files) | Created & synced after Phase 1 (2026-12-19) |
| Frontend application (`client/`) | Phases 1–3 + Phase 4 Tasks 1–2 (`/listings` live + `/listings/:id`) Implemented (`oxlint` 0/0, `vite build` passed) |
| Live browser responsive/nav/console checks | Blocked (Chrome `DevToolsActivePort` unavailable) |
| Backend application (`server/`) | Phase 3 Complete Backend (`Express` + `Mongoose` + `Firebase Admin` + `User` + `Listing` CRUD + Cloudinary Images) |
| Automated unit/integration tests | `server/tests/*.test.js` (`node --test`: 45/45 passed — mocked external SDKs & in-memory stubs) |
| Deployment | Not started |
