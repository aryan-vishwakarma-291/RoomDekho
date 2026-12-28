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

## [0.3.0-step1] — Phase 3, Step 1: Backend Room Listing Management

### 2026-12-24 — Listing Model, CRUD APIs & Ownership Protection
- Added `server/src/models/Listing.js` (Mongoose schema matching `DATABASE_SCHEMA.md`: `ownerId`, `title`, `description`, `category`, `rent`, `deposit`, `location` with optional GeoJSON `coordinates`, `facilities`, `images` defaulting `[]`, `availabilityStatus`, `moderationStatus`, `moderationNote`, indexes, and `serializeListing`).
- Added `server/src/utils/listingValidation.js` with strict field allowlists, rejection of `ownerId`/`moderationStatus`/`images` tampering, partial `location` dot-notation updates, safe `parseListQuery` (regex escaping, pagination cap `50`), and ObjectId validation.
- Added `server/src/controllers/listingController.js` and `server/src/routes/listingRoutes.js`: `GET /api/listings` (public, active-only), `GET /api/listings/mine` (`owner`), `GET /api/listings/:id` (public, active-only), `POST /api/listings` (`owner`), `PATCH /api/listings/:id` (listing owner only), `PATCH /api/listings/:id/availability` (listing owner only), and `DELETE /api/listings/:id` (listing owner only). Mounted `/api/listings` in `server/src/app.js` and added `CastError` → `400 INVALID_ID` handling in `errorHandler.js`.
- Added `server/tests/listingApi.test.js` (`npm --prefix server test`: **36/36 passed**, 0 warnings), updated `check` script in `server/package.json`, and verified real `app.js` `401`/`400` responses.
- Deferred Cloudinary image uploads and Owner UI to the next Phase 3 steps; did **not** modify `client/`.
- Updated `PROJECT_MEMORY.md`, `DATABASE_SCHEMA.md`, `API_DOCUMENTATION.md`, `DEVELOPMENT_PHASES.md`, `TASK_TRACKER.md`, `TESTING.md`, and `CHANGELOG.md`.

### 2026-12-24 — Phase 3, Step 2: Frontend Owner Listing Management
- Added listing API helpers in `client/src/services/api.js` (`fetchMyListings`, `fetchListingById`, `createListing`, `updateListing`, `updateListingAvailability`, `deleteListing`).
- Added `client/src/utils/listingValidation.js` (client validation mirroring backend rules, facility label formatter, and category placeholder image mapper).
- Added `client/src/components/common/ConfirmDialog.jsx` and `client/src/components/owner/ListingForm.jsx` (shared create/edit form with honest placeholder photo notice).
- Added `OwnerDashboardPage.jsx` (`/owner/dashboard`), `CreateListingPage.jsx` (`/owner/listings/new`), and `EditListingPage.jsx` (`/owner/listings/:id/edit`).
- Wired protected owner routes (`ProtectedRoute` + `RoleRoute allowedRoles={['owner']}`) and page titles in `App.jsx`, plus owner-aware CTAs in `Navbar.jsx` and `HomePage.jsx`. Existing homepage, search, filters, sorting, and preview dialog untouched.
- Fixed 2 `oxlint` `react(set-state-in-effect)` warnings; verified `oxlint` (`0` warnings, `0` errors across 40 files), `vite build` (`1.77s`), and `listingValidation.js` (12 assertions). Cloudinary uploads deferred.
- Updated `PROJECT_MEMORY.md`, `DEVELOPMENT_PHASES.md`, `TASK_TRACKER.md`, `TESTING.md`, `CHANGELOG.md`, and `client/README.md`.

### 2026-12-24 — Phase 3, Step 3: Cloudinary Listing Image Integration (Backend)
- Installed `cloudinary` and `multer` in `server/` (`10` packages added, `0` vulnerabilities).
- Updated `server/.env.example` and `server/src/config/env.js` with `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` (server-only; `0` references in `client/`).
- Added `server/src/config/cloudinary.js` (lazy init, `secure: true`, safe `503` when unconfigured), `server/src/services/cloudinaryService.js` (`uploadImageBuffer`, `deleteImage`, `deleteImages`), and `server/src/middleware/upload.js` (`memoryStorage`, JPEG/PNG/WebP allowlist, `5 MB` max, `8` images max, magic-byte validation).
- Extended `listingController.js` & `listingRoutes.js`: `POST /api/listings/:id/images` (pre-upload ownership guard, multi-image upload, DB rollback cleanup), `DELETE /api/listings/:id/images` (listing-scoped `publicId` validation, rejects URLs), and automatic Cloudinary cleanup on `DELETE /api/listings/:id`.
- Wired `initializeCloudinary()` in `server/src/server.js`.
- Added `server/tests/listingImages.test.js` (`npm --prefix server test`: **45/45 passed**), updated `check` script, probed real `app.js` `401` responses, confirmed zero Cloudinary references in `client/`, and verified `npm --prefix client run build` (`2.40s`).
- Updated `PROJECT_MEMORY.md`, `API_DOCUMENTATION.md`, `SECURITY.md`, `DEVELOPMENT_PHASES.md`, `TASK_TRACKER.md`, `TESTING.md`, and `CHANGELOG.md`.

### 2026-12-24 — Phase 3, Step 4: Frontend Multi-Image Upload & Gallery UI
- Added `client/src/components/owner/ListingImagePicker.jsx` (multi-file JPEG/PNG/WebP picker, `<=5 MB`, `<=8` max, `useMemo`/`URL.revokeObjectURL` local previews, remove pending & uploaded images, placeholder fallback).
- Extended `client/src/services/api.js` (`FormData` handling + `uploadListingImages` + `removeListingImage`) and `client/src/utils/listingValidation.js` (`validateSelectedImages`, `getListingImageUrls`).
- Wired image upload & removal into `ListingForm.jsx`, `CreateListingPage.jsx` (redirects to Edit on post-create upload failure to prevent duplicate listings), and `EditListingPage.jsx`.
- Updated `OwnerDashboardPage.jsx`, `ListingCard.jsx`, and `ListingPreviewDialog.jsx` (interactive multi-image gallery with prev/next + thumbnails) to render Cloudinary `images[]` with fallback to sample/placeholder photos.
- Verified `oxlint` (`0/0`, 41 files), `vite build` (`1.90s`), and image helper assertions (`10/10`).
- Updated `PROJECT_MEMORY.md`, `DEVELOPMENT_PHASES.md`, `TASK_TRACKER.md`, `TESTING.md`, and `CHANGELOG.md`.

## [0.4.0-task1] — Phase 4, Task 1: Standalone Listing Detail Page

### 2026-12-24 — `/listings/:id` Detail Page & Lightbox Gallery
- Added `client/src/pages/ListingDetailPage.jsx` calling `fetchListingById(id)` (`GET /api/listings/:id`) with multi-image gallery (prev/next controls, counter, thumbnail strip, native `<dialog>` full-size lightbox, placeholder fallback), title, rent/deposit, location (`locality`, `city`, optional `address`), description, category, facilities grid, availability status badge & description, public owner summary, and loading/not-found/error-with-retry states.
- Registered `/listings/:id` and updated `resolvePageTitle()` in `client/src/App.jsx`.
- Added `"View public page"` button linking active owner listings to `/listings/:id` in `OwnerDashboardPage.jsx`.
- Left favourites, enquiries, and sample browsing cards untouched as requested.
- Verified `oxlint` (`0` warnings, `0` errors across 42 files) and `vite build` (`3.08s`).
- Updated `PROJECT_MEMORY.md`, `DEVELOPMENT_PHASES.md`, `TASK_TRACKER.md`, `TESTING.md`, and `CHANGELOG.md`.

### 2026-12-24 — Phase 4, Task 2: Live Listing Discovery (`/listings`)
- Added `fetchListings(params)` to `client/src/services/api.js` calling `GET /api/listings` with clean query parameter serialization.
- Replaced `sampleListings.js` on `client/src/pages/ListingsPage.jsx` with live MongoDB-backed discovery: URL-synced search (`q`), `city`, `locality`, `category`, `minRent`/`maxRent` (with inline validation), multi-select `facilities`, `availability`, `sort` (`newest`, `price_asc`, `price_desc`), pagination (`limit=9`, page reset on filter/sort change), 200ms fetch debounce + race-condition cancellation guard, active filter chips, skeleton loading, empty, error, and retry states.
- Updated `client/src/components/listings/ListingCard.jsx` to support both live API shape and `HomePage` sample shape, format facility labels, and link every live listing card (image, title, `"View details"`) to `/listings/:id`.
- Left favourites and enquiries deferred; did not modify unrelated files or backend code.
- Verified `npm --prefix server test` (**45/45 passed**, `6.66s`), `oxlint` (**0/0**, 42 files), and `vite build` (`2.72s`).
- Updated `PROJECT_MEMORY.md`, `DEVELOPMENT_PHASES.md`, `TASK_TRACKER.md`, `TESTING.md`, and `CHANGELOG.md`.

### 2026-12-25 — Demo Discovery Seed Script (`server/src/scripts/seedDemoListings.js`)
- Added idempotent demo seed/cleanup script using existing `Listing` schema (`[RD-DEMO-SEED: RD-DEMO-01]`..`15` marker inside `description`, `images: []`, `moderationStatus: 'active'`, validated via `validateCreateListingBody()`).
- Added npm scripts in `server/package.json`: `seed:demo`, `seed:demo:status`, `seed:demo:dry-run`, `seed:demo:clean`; added script to `check`.
- Seeded 15 realistic listings across Indore (5), Bhopal (5), and Ujjain (5), covering `room`/`pg`/`flat`/`apartment`, rents ₹3,200–₹14,800, facilities incl. `wifi`, `ac`, `parking`, `furnished`, `kitchen`, `laundry`, and statuses `available` (11), `occupied` (2), `paused` (2), dynamically assigned to the existing active MongoDB owner (`realListingCount: 1` untouched).
- Verified idempotency (`Inserted: 0, Skipped: 15`) and probed real `app.js` `GET /api/listings` across 18 filter/sort/pagination queries against MongoDB Atlas (all HTTP `200`).
- Updated `PROJECT_MEMORY.md`, `TASK_TRACKER.md`, `TESTING.md`, and `CHANGELOG.md`.

### 2026-12-25 — Phase 4, Task 3: Favourites (Full Stack)
- **Backend:** Added Mongoose `Favorite` model (`server/src/models/Favorite.js`, unique `{ userId: 1, listingId: 1 }` compound index, safe `serializeFavorite` handling deleted/hidden listings without leaking owner PII), `favoriteController.js`, and renter-only `favoriteRoutes.js` mounted at `/api/favorites` (`GET /ids`, `GET /`, `POST /:listingId`, `DELETE /:listingId`) with duplicate prevention (`409` + race `11000`), per-user isolation, and safe deletion of removed listings.
- **Backend Tests:** Added `server/tests/favoriteApi.test.js` (`npm --prefix server test`: **51/51 passed** across 14 suites), updated `check` script, and verified real `app.js` `401` responses on all 4 routes.
- **Frontend:** Added `favoriteValidation.js` (`12/12` assertions), API helpers in `services/api.js`, `FavoritesContext`/`FavoritesProvider` wired in `main.jsx`, reusable `FavoriteButton` (icon + labeled button variants) integrated into `ListingCard` and `ListingDetailPage`, renter-protected `FavoritesPage` (`/favorites`, handling removed/unavailable listings cleanly with remove buttons and pagination), and renter `Saved` count link in `Navbar.jsx`.
- **Verification:** `oxlint` (**0/0**, 47 files) and `vite build` (`4.34s`). Enquiries and messaging remain deferred to Phase 5.
- Updated `PROJECT_MEMORY.md`, `DEVELOPMENT_PHASES.md`, `TASK_TRACKER.md`, `DATABASE_SCHEMA.md`, `API_DOCUMENTATION.md`, `TESTING.md`, and `CHANGELOG.md`.

### 2026-12-25 — Phase 5, Task 1: Enquiry System (Full Stack)
- **Backend:** Added Mongoose `Enquiry` model (`server/src/models/Enquiry.js`, statuses `pending`/`responded`/`closed`, partial unique index preventing duplicate active enquiries per renter+listing, minimal PII participant serialization), `enquiryValidation.js`, `enquiryController.js`, and `enquiryRoutes.js` mounted at `/api/enquiries` (`POST /` renter-only, `GET /sent` renter-only, `GET /received` owner-only with counts, `PATCH /:id/status` listing-owner-only). Never modifies `Listing.availabilityStatus`.
- **Backend Tests:** Added `server/tests/enquiryApi.test.js` (`npm --prefix server test`: **57/57 passed** across 16 suites), updated `check` script, and verified real `app.js` `401` responses on all 4 routes.
- **Frontend:** Added `enquiryValidation.js` (`10/10` assertions), API helpers in `services/api.js`, `EnquiryForm.jsx` embedded in `ListingDetailPage.jsx`, renter-protected `MyEnquiriesPage.jsx` (`/enquiries`), `OwnerEnquiriesSection.jsx` rendered in `OwnerDashboardPage.jsx`, and renter `Enquiries` link in `Navbar.jsx`.
- **Verification:** `oxlint` (**0/0**, 51 files) and `vite build` (`2.08s`). Socket.IO, real-time messaging, and phone contact remain deferred to later Phase 5 tasks.
- Updated `PROJECT_MEMORY.md`, `DEVELOPMENT_PHASES.md`, `TASK_TRACKER.md`, `DATABASE_SCHEMA.md`, `API_DOCUMENTATION.md`, `DECISIONS.md`, `TESTING.md`, and `CHANGELOG.md`.

### 2026-12-25 — Phase 5, Task 2: Real-Time Messaging with Socket.IO
- **Dependencies:** Installed `socket.io` (`server/`) and `socket.io-client` (`client/`, `0` vulnerabilities). Added `VITE_SOCKET_URL` to `client/.env.example`.
- **Backend:** Added enquiry-linked Mongoose `Message` model (`server/src/models/Message.js`, unique partial `clientMessageId` dedup index, no duplicate `Conversation` collection per **D-011**), `messageValidation.js`, shared `messageService.js`, `/api/messages` REST APIs (`messageController.js`, `messageRoutes.js`: unread count, conversations list, paginated chronological history, REST send fallback, mark-read), and Firebase-authenticated `socket/socketServer.js` wired into `http.createServer(app)` in `server.js`.
- **Backend Tests:** Added `server/tests/messaging.test.js` (`npm --prefix server test`: **64/64 passed** across 19 suites), updated `check` script, and verified real `app.js` `401` responses on all 5 `/api/messages/*` routes.
- **Frontend:** Added `messageValidation.js` (`7/7` assertions), `services/socket.js`, `services/api.js` message helpers, `MessagesContext`/`MessagesProvider` (wired in `main.jsx`), responsive two-pane `MessagesPage.jsx` (`/messages`, `/messages/:enquiryId`) with REST fallback, reconnect handling, duplicate prevention, unread badges, read ticks, and closed-thread lock banner; added `Messages` link + live unread count in `Navbar.jsx`, and thread links in `MyEnquiriesPage.jsx` / `OwnerEnquiriesSection.jsx`.
- **Verification:** Fixed 1 `oxlint` warning in `MessagesProvider.jsx`; verified `oxlint` (**0/0**, 56 files) and `vite build` (`1.63s`). Phone contact and online payments remain excluded.
- Updated `PROJECT_MEMORY.md`, `DEVELOPMENT_PHASES.md`, `TASK_TRACKER.md`, `DATABASE_SCHEMA.md`, `API_DOCUMENTATION.md`, `SECURITY.md`, `DECISIONS.md`, `TESTING.md`, and `CHANGELOG.md`.

### 2026-12-25 — Unread Count & Read-Status Synchronization Fix
- **Backend:** Updated `messageService.js`, `socketServer.js`, and `messageController.js` to return and broadcast MongoDB-authoritative `conversationUnreadCount`, `recipientUnreadCount`, `readerId`, and `readerUnreadCount`, and consolidated `messages:read` into a single chained room emit (`enquiry:<id>`, `user:<other>`, `user:<reader>`) to eliminate missing reader events and duplicates.
- **Frontend:** Updated `MessagesProvider.jsx` (user-scoped unread state, immediate socket payload updates with REST fallback) and `MessagesPage.jsx` (removed `connected` dependency churn causing thread reload races, synced `totalUnread` from `fetchConversations`, added REST fallback on `markThreadRead`, preserved sender row unread counts, and applied cross-tab `messages:read` clears).
- **Tests & Checks:** Extended `server/tests/messaging.test.js`; verified `server` (`64/64` passed), `client` `oxlint` (`0/0`, 56 files), and `vite build` (`2.08s`).
- Updated `TESTING.md` and `CHANGELOG.md`.

### 2026-12-25 — Phase 6, Step 1: Security Hardening
- Installed `helmet` and `express-rate-limit` in `server/` (`0` audit vulnerabilities).
- Created `server/src/middleware/rateLimit.js` (named `{ rateLimit }` import, draft-7 `RateLimit` headers, JSON `429` envelope matching `errorHandler.js`, `generalApiLimiter` 300/15m skipping `/api/health`, plus strict write limiters: `authSyncLimiter` 20/15m, `listingWriteLimiter` 30/15m, `enquiryWriteLimiter` 15/15m, `messageWriteLimiter` 30/1m).
- Updated `server/src/app.js` (production `trust proxy = 1` for Render, `helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } })` before CORS/parsers, `/api` general limiter) and attached route-level strict limiters in `userRoutes.js`, `listingRoutes.js`, `enquiryRoutes.js`, and `messageRoutes.js` without altering auth/ownership/Multer ordering.
- Added `server/tests/securityHardening.test.js` and updated `check` script; verified **69/69 passed** across 21 suites and `0` deprecation warnings after named-export fix.
- Updated `PROJECT_MEMORY.md`, `DEVELOPMENT_PHASES.md`, `TASK_TRACKER.md`, `SECURITY.md`, `TESTING.md`, and `CHANGELOG.md`.

### 2026-12-25 — Phase 6, Step 2: Report Model, API & Listing Report Modal
- **Backend:** Added Mongoose `Report` model (`server/src/models/Report.js`, `listing`/`user` targets, 6 reasons, statuses `open`/`reviewed`/`resolved`/`dismissed`, partial unique open-report index), `reportValidation.js`, `reportController.js`, `reportRoutes.js` mounted at `/api/reports` (`POST /` with `reportWriteLimiter` 10/15m, target existence validation, self-report blocking, duplicate `409` + race `11000`).
- **Backend Tests:** Added `server/tests/reportApi.test.js` (`npm --prefix server test`: **73/73 passed** across 23 suites), updated `check` script, and verified real `app.js` `401` + `RateLimit` header probe.
- **Frontend:** Added `submitReport()` in `client/src/services/api.js`, `ReportDialog.jsx` (native `<dialog>`, guest login prompt, validation, loading/duplicate submit lock, success/error feedback), and `"Report this listing"` action on `ListingDetailPage.jsx`.
- **Verification:** `oxlint` (**0/0**, 57 files) and `vite build` (`2.36s`). Admin dashboard remains deferred to Phase 6 Steps 3–4.
- Updated `PROJECT_MEMORY.md`, `DEVELOPMENT_PHASES.md`, `TASK_TRACKER.md`, `DATABASE_SCHEMA.md`, `API_DOCUMENTATION.md`, `TESTING.md`, and `CHANGELOG.md`.

### 2026-12-25 — Phase 6, Step 3: Admin Backend APIs & CLI Promotion Script
- Added `server/src/utils/adminValidation.js`, `server/src/controllers/adminController.js` (`serializeAdminUser` explicitly omits `firebaseUid`), and `server/src/routes/adminRoutes.js` mounted at `/api/admin` (`authenticate` + `requireRole('admin')`): `GET /stats`, `GET /users`, `PATCH /users/:id/status` (blocks self-suspension `400` and suspending other admins `403`; disconnects live Socket.IO sockets on suspension), `GET /listings`, `PATCH /listings/:id/moderation`, `DELETE /listings/:id` (with Cloudinary `deleteImages` cleanup), `GET /reports` (safe target hydration), and `PATCH /reports/:id` (`reviewed`/`resolved`/`dismissed` + `resolvedBy`).
- Added local-only CLI promotion script `server/src/scripts/promoteAdmin.js` (`npm --prefix server run admin:promote -- --email <email>`).
- Added `server/tests/adminApi.test.js` (`npm --prefix server test`: **77/77 passed** across 25 suites), updated `check` script, probed `401` on all 8 real `app.js` admin routes, and verified safe CLI invalid-email exit. Frontend admin dashboard remains deferred to Step 4.
- Updated `API_DOCUMENTATION.md`, `DATABASE_SCHEMA.md`, `SECURITY.md`, `TESTING.md`, `PROJECT_MEMORY.md`, `DEVELOPMENT_PHASES.md`, `TASK_TRACKER.md`, and `CHANGELOG.md`.

### 2026-12-25 — Phase 6, Step 4: Frontend Admin Dashboard UI (`/admin`)
- Added 8 reusable admin API helpers to `client/src/services/api.js` following existing Bearer ID token handling.
- Added modular components under `client/src/components/admin/`: `AdminUsersTab.jsx` (search, role/status filters, pagination, `ConfirmDialog` suspend/reactivate, protected self/admin rows), `AdminListingsTab.jsx` (all listings incl. hidden/removed, search/filters, moderation status + note editor, permanent delete with `ConfirmDialog` & Cloudinary cleanup message), and `AdminReportsTab.jsx` (status/target filters, pagination, target/reporter context, review/resolve/dismiss + admin notes).
- Added `AdminDashboardPage.jsx` (`/admin`, `ProtectedRoute` + `RoleRoute allowedRoles={['admin']}`, live KPIs from `GET /api/admin/stats`, zero hardcoded numbers) and admin-only `Admin` link in `Navbar.jsx` (desktop & mobile).
- Verified `oxlint` (**0/0**, 61 files) and `vite build` (`1.95s`). Backend APIs unchanged; Phase 7 deployment not started.
- Updated `PROJECT_MEMORY.md`, `DEVELOPMENT_PHASES.md`, `TASK_TRACKER.md`, `API_DOCUMENTATION.md`, `TESTING.md`, and `CHANGELOG.md`.

### 2026-12-25 — Phase 6 Final Verification
- Re-ran full automated suite with zero application code changes needed: `server` `check` (exit `0`, 55 JS files), `server` `test` (**25 suites, 77/77 passed, 0 failed, 0 skipped, 0 todo**, `15.93s`), `client` `oxlint` (**0 warnings, 0 errors**, 61 files), and `client` `vite build` (`2.21s`, 2335 modules).
- Verified `10` backend test files cover every model, validator, controller, route, middleware, and Socket.IO handler; confirmed `0` secret leaks in `client/src/**` and no `.env` or credential files in `git status`.
- Updated `PROJECT_MEMORY.md`, `DEVELOPMENT_PHASES.md`, `TASK_TRACKER.md`, `TESTING.md`, and `CHANGELOG.md`.

### 2026-12-26 — Phase 7, Step 1: Backend Production Configuration
- Updated `server/src/config/env.js` with `parseClientOrigins()` to strip trailing slashes, support comma-separated origins, preserve localhost defaults in development, and throw on missing/blank `CLIENT_ORIGIN` in production.
- Updated `server/src/middleware/errorHandler.js` to respect `err.status` alongside `err.statusCode` and map `entity.parse.failed` → `400 INVALID_JSON` and `entity.too.large` → `413 PAYLOAD_TOO_LARGE` without exposing stack traces.
- Extended `server/tests/securityHardening.test.js` (`npm --prefix server test`: **26 suites, 80/80 passed**, `18.37s`, 0 warnings).
- Updated `CHANGELOG.md` and `TESTING.md`.

### 2026-12-26 — Phase 7, Step 2: Vercel SPA Routing & Frontend Production Config
- Created `client/vercel.json` rewriting `/(.*)` to `/index.html` so React Router deep links work on reload/direct open on Vercel.
- Updated `client/src/services/api.js` (exported `resolveApiBaseUrl()` — fails with clear `CONFIG_ERROR` in production if `VITE_API_BASE_URL` is missing, preserves localhost fallback in dev, strips trailing slashes).
- Updated `client/src/services/socket.js` (exported `resolveSocketUrl()` — fails clearly in production if `VITE_SOCKET_URL` is missing, preserves dev fallback and trailing-slash stripping).
- Verified `client/vercel.json`, config guard assertions (**7/7 passed**), `oxlint` (**0/0**, 61 files), and `vite build` (`2.12s`). No backend files modified; nothing deployed.
- Updated `TESTING.md` and `CHANGELOG.md`.

### 2026-12-26 — Enquiry Status Workflow Improvements
- **Backend:** Added `ALLOWED_ENQUIRY_TRANSITIONS` in `server/src/models/Enquiry.js`; updated `server/src/services/messageService.js` (`persistMessage` atomically auto-promotes `pending` → `responded` on the owner's first non-duplicate reply without touching `Listing.availabilityStatus`, plus shared `emitEnquiryStatusUpdated`); updated `messageController.js` and `socketServer.js` to include `enquiryStatus`/`statusChanged` and broadcast `enquiry:statusUpdated` to `enquiry:<id>`, `user:<renterId>`, and `user:<ownerId>`.
- **Status Transition Guards:** Updated `server/src/controllers/enquiryController.js` (`updateEnquiryStatus`) to lock `closed` enquiries (`409 ENQUIRY_CLOSED`), reject `responded` → `pending` (`409 INVALID_STATUS_TRANSITION`), use atomic `findOneAndUpdate` for concurrent safety (`409 STATUS_CONFLICT`), map MongoDB `11000` errors to `409 ACTIVE_ENQUIRY_EXISTS`, and emit `enquiry:statusUpdated` on manual updates.
- **Frontend:** Added `getAllowedOwnerStatusOptions()` in `client/src/utils/enquiryValidation.js`; updated `OwnerEnquiriesSection.jsx` (live `enquiry:statusUpdated` sync, read-only closed lock banner, transition-restricted dropdown, `ConfirmDialog` before permanent close, external prop sync), `MyEnquiriesPage.jsx` (live `enquiry:statusUpdated` sync + `Refresh` button), and `MessagesPage.jsx` (live status/lock updates on `enquiry:statusUpdated` & `conversation:updated`, immediate sync on send ack/REST response and `ENQUIRY_CLOSED` error).
- **Verification:** `server` `check` (exit `0`, 55 files), `server` `test` (**26 suites, 83/83 passed, 0 failed**, `13.02s`), `enquiryValidation` helper check (**3/3**), `client` `oxlint` (**0 warnings, 0 errors**, 61 files), and `vite build` (`2.42s`).
- Updated `API_DOCUMENTATION.md`, `TESTING.md`, `PROJECT_MEMORY.md`, `TASK_TRACKER.md`, and `CHANGELOG.md`.

### 2026-12-28 — Frontend User-Facing Copy Audit & Cleanup
- Audited all 61 files in `client/src/` and `client/index.html` and removed/replaced development phase labels, MVP/preview/sample notices, technical stack mentions, env-file setup instructions, and internal jargon across 21 files:
  - Layout & Home: `Footer.jsx`, `HomePage.jsx`, `CategoryCard.jsx`, `ListingPreviewDialog.jsx`, `NoticeDialog.jsx`, `sampleListings.js`.
  - Auth & Services: `LoginPage.jsx`, `ProfilePage.jsx`, `RoleRoute.jsx`, `AuthCardLayout.jsx`, `AuthProvider.jsx`, `firebase.js`, `api.js` (also removed unused `API_CONFIG_ERROR`).
  - Marketplace, Owner, Messaging & Admin: `ListingsPage.jsx`, `ListingDetailPage.jsx`, `OwnerDashboardPage.jsx`, `ListingImagePicker.jsx`, `MessagesPage.jsx`, `FavoriteButton.jsx`, `AdminListingsTab.jsx`, `AdminUsersTab.jsx`.
- Preserved all validation errors, enquiry rules, safety tips, manual availability notices, layout, and `resolveApiBaseUrl()`/`resolveSocketUrl()` production configuration guards.
- Note: `HomePage.jsx` still reads featured cards from `client/src/data/sampleListings.js` (data source unchanged in this copy-only pass).
- Verified with full-source regex scan (`0` remaining user-visible dev/tech strings), `oxlint` (**0 warnings, 0 errors**, 61 files), and `vite build` (**passed**, `2.05s`).
- Updated `CHANGELOG.md`, `TESTING.md`, `PROJECT_MEMORY.md`, and `TASK_TRACKER.md`.
