# RoomDekho — Testing Strategy & Results

**Status:** Phase 1–6 Complete + Phase 7 Deployment Prep Verified (Server Tests 83/83, Client Lint 0/0, Client Build Passed); Live E2E Pending
**Last Updated:** 2026-12-28

---

## 1. Testing Principles
- Never mark a test as **Passed** unless it was actually executed and observed.
- Every phase ends with verification checks matching its acceptance criteria.
- Record bugs discovered, root causes, and fixes accurately.

## 2. Planned Test Cases

| ID | Phase | Category | Test Scenario | Expected Result | Actual Result | Status |
| --- | --- | --- | --- | --- | --- | --- |
| T-101 | 1 | UI / Build | Run `npm run lint` and `npm run build` in `client/` | Build and lint succeed with zero errors | `oxlint`: 0 warnings, 0 errors (70ms). `vite build`: succeeded in 1.46s (`dist/assets/index-Cul3OpUk.css` 41.52 kB, `index-sZu_GTIk.js` 323.29 kB). | Passed |
| T-101b | 1 | Data / Assets | Verify `sampleListings.js` image paths, categories, statuses, and filter/sort values via Node | All local image files exist; zero invalid metadata | `9` listings (`6` featured, `2` PG, `7` available, `1` paused, `1` occupied), min `₹7,200`, max `₹24,000`, `bengaluru+room=1`, `0` missing images, `0` invalid categories/statuses. | Passed |
| T-102 | 1 | Responsive | Check Homepage & Listings in Chrome at `360px`, `768px`, `1280px` | No horizontal overflow, clear nav/CTAs | Not executed — `chrome_devtools` MCP blocked (`ENOENT: DevToolsActivePort`). Static CSS/layout audit performed and 3 responsive/contrast defects fixed. | Blocked |
| T-103 | 1 | Navigation & Flows | Test nav links, SearchBar, filters, sorting, preview dialog, notice dialogs, 404, console errors | Routes/flows work with zero console errors | Not executed — `chrome_devtools` MCP blocked (`ENOENT: DevToolsActivePort`). | Blocked |
| T-200 | 2 | Backend / Health | Run `server` syntax check, start `server.js`, probe `GET /api/health`, `GET /api/unknown`, and CORS | `200` health JSON, `404` unknown route, allowed/rejected CORS, graceful dev start | `node --check` passed on all 8 files; `/api/health` returned `200` (`database: "disconnected"` without `MONGODB_URI`); `/api/unknown` returned `404`; CORS allowed `http://localhost:5173` and returned `403` for `https://evil.example`. `git check-ignore` confirmed `.env` & service-account JSONs ignored. | Passed |
| T-201 | 2 | Auth (Unit) | Verify `verifyFirebaseToken` middleware, `extractBearerToken`, and `normalizePrivateKey` (`node --test`) | `401` missing/malformed/expired/revoked/invalid tokens, `503` unconfigured, `500` unexpected, valid sets `req.firebaseUser` without trusting `role` | `npm --prefix server test`: **14/14 passed** (0 failed, 1.88s) with mocked verifier; `npm --prefix server run check` exited `0`. | Passed (Mocked) |
| T-202 | 2 | Auth E2E (Live) | Register, login, persist session across reload, update `/profile`, logout, verify `401`/`403` live | Real Firebase ID token verifies and syncs with MongoDB | Not run — `client/.env` (`VITE_FIREBASE_*`) not created yet. | Blocked |
| T-203 | 2 | RBAC & Tampering | Attempt `role: "admin"` on `/api/users/sync`, `role`/`status` on `/api/users/me`, `requireRole`, and suspended account checks | `400` on tampering, `403` on wrong role/suspended | `server/tests/userApi.test.js`: **10/10 passed** (24/24 total). Real `app.js` returned `401` on all 3 unauthenticated `/api/users/*` routes. | Passed (Mocked) |
| T-301 | 3 | Listing CRUD | Create, list public active, get by ID, get mine, update, toggle availability, delete (`listingApi.test.js`) | JSON CRUD + filtering + sorting + pagination work cleanly | `server/tests/listingApi.test.js`: **12/12 passed** (36/36 total). Real `app.js` returned `401` on protected routes and `400` on invalid `:id`. *(Cloudinary uploads deferred.)* | Passed (Mocked) |
| T-302 | 3 | Ownership | Owner B tries to edit, toggle availability, or delete Owner A's listing; renter tries writes | Returns `403 Forbidden` | Verified in `server/tests/listingApi.test.js` — all cross-owner & renter mutations return `403`; hidden/removed return `404` publicly. | Passed (Mocked) |
| T-303 | 3 | Availability | Owner toggles `available` → `occupied` → `paused` | Status persists; invalid status rejected (`400`) | Verified in `server/tests/listingApi.test.js` (`403` wrong owner, `400` invalid enum, `200` owner update). | Passed (Mocked) |
| T-304 | 3 | Upload Security | Upload unsupported MIME type, spoofed magic bytes, oversized (`>5 MB`), `>8` total, cross-owner, and foreign `publicId` delete | Rejected with `400`/`403`/`404` | `server/tests/listingImages.test.js`: **9/9 passed** (45/45 total). Includes multi-image upload, DB-failure rollback, and listing-delete cleanup checks. | Passed (Mocked) |
| T-401 | 4 | Public Browse | Guest searches city/locality, filters, sorts | Returns matching active listings; URL synced | Not run | Planned |
| T-402 | 4 | Favourites | Guest clicks Save Favourite | Redirects to login | Not run | Planned |
| T-403 | 4 | Favourites | Logged-in renter saves & removes favourite | Persists across page reloads | Not run | Planned |
| T-501 | 5 | Enquiries | Renter sends enquiry for available listing | Enquiry saved; listing stays `available` | Not run | Planned |
| T-502 | 5 | Enquiries | Owner updates enquiry status (`responded`/`closed`); auto `pending` → `responded` on first owner chat reply; closed immutability | Transitions enforced (`409` on invalid/closed/race/`11000`), `enquiry:statusUpdated` emitted, availability unchanged | Verified in `server/tests/enquiryApi.test.js` & `server/tests/messaging.test.js` (**83/83** total backend tests passed, 0 failed). Live multi-browser E2E pending. | Passed (Mocked) |
| T-503 | 5 | Messaging | Real-time Socket.IO chat between renter & owner | Messages persist and deliver live | Not run | Planned |
| T-504 | 5 | Chat Security | Unrelated user tries to join/read conversation | Rejected (`403` / socket error) | Not run | Planned |
| T-601 | 6 | Admin Security | Renter/Owner hits `/api/admin/*` | Returns `403 Forbidden` | Not run | Planned |
| T-602 | 6 | Moderation | Admin hides/removes reported listing | Listing no longer visible publicly | Not run | Planned |
| T-603 | 6 | Suspension | Admin suspends user; user calls protected API | Returns `403 Forbidden` | Not run | Planned |
| T-604 | 6 | Hardening | Burst requests to rate-limited endpoint | Returns `429 Too Many Requests` | Not run | Planned |
| T-701 | 7 | Deployment | Full smoke test on Vercel + Render live URLs | Core flows succeed without CORS/console errors | Not run | Planned |

## 3. Manual Testing Log
- **2026-12-19 (Phase 1 build & lint):**
  - Ran `npm --prefix client run lint` (`oxlint`): initially reported 1 warning (`react(purity)` on `new Date().getFullYear()` in `Footer.jsx`), fixed by extracting `CURRENT_YEAR` to module scope; re-run passed with **0 warnings, 0 errors**.
  - Ran `npm --prefix client run build` (`vite build`): succeeded in **1.44s**, transformed `2253` modules, emitted `dist/index.html`, CSS (`39.88 kB`), and JS (`323.03 kB`).
  - Attempted live browser verification against `http://127.0.0.1:4173/` (`vite preview`): **blocked** because Chrome remote debugging was not active (`Could not find DevToolsActivePort`). Stopped the preview server cleanly afterward.

- **2026-12-19 (Phase 1 verification retry & static/CSS audit):**
  - Started `vite preview --host 127.0.0.1 --port 4173 --strictPort` and retried Chrome browser subagent verification: **blocked** again (`ENOENT: C:\Users\Lenovo\AppData\Local\Google\Chrome\User Data\DevToolsActivePort`).
  - Audited compiled Tailwind v4 CSS (`dist/assets/*.css`), component layouts for `360px`/`768px`/`1280px`, and `sampleListings.js` assets/data:
    - Caught a real Tailwind v4 class-order defect (`.text-white` emitted after `.text-brand-900`) that would have rendered white-on-white text on the Owner Callout `"List your property"` button.
    - Caught `360px` mobile truncation/wrapping polish issues on the Hero eyebrow badge and Hero image info bar.
    - Verified all 5 image assets exist in `client/public/images/` and `sampleListings.js` counts/sort bounds match expectations via Node ESM check.
  - Applied fixes, re-ran `oxlint` (**0 warnings, 0 errors**, 70ms) and `vite build` (**passed**, 1.46s), and stopped the temporary preview server cleanly.
- **2026-12-22 (Phase 2, Step 1 — Backend foundation):**
  - Ran `npm --prefix server run check` (`node --check` across all 8 ESM files): **passed** with exit code `0`.
  - Probed Express app directly on ephemeral localhost port:
    - `GET /api/health` → `200 OK` (`{ success: true, data: { status: "ok", environment: "development", database: "disconnected" } }`).
    - `GET /api/unknown` → `404 Not Found` (`code: "NOT_FOUND"`).
    - `GET /api/health` with `Origin: http://localhost:5173` → `access-control-allow-origin: http://localhost:5173`.
    - `GET /api/health` with `Origin: https://evil.example` → `403` (`code: "CORS_FORBIDDEN"`).
  - Spawned `node src/server.js` on `PORT=5059` (no `MONGODB_URI` set): logged warning, skipped MongoDB connection cleanly in development, served `200 OK` on `/api/health`, and terminated cleanly via `SIGTERM`.
  - Verified `git check-ignore -v server/.env client/.env server/firebase-adminsdk-test.json`: all ignored by root `.gitignore`.
  - Live MongoDB Atlas connection was **not** tested (no `MONGODB_URI` configured yet).

## 4. Automated Testing Log
- **2026-12-28 (Frontend User-Facing Copy Audit & Cleanup):**
  - Cleaned dev/phase/MVP/sample/tech-stack copy across 21 files in `client/src/` while keeping layout, validation, enquiry guidance, and prod config guards intact.
  - Full-source regex scan across `client/index.html` and `client/src/**`: **0** remaining user-visible dev/tech/phase strings (only 2 real locality names `'Hinjewadi Phase 1'` / `'DLF Phase 3'`, imports, and JSX code comments matched).
  - Ran `npm --prefix client run lint` (`oxlint`): **0 warnings, 0 errors** (`433ms`, 61 files).
  - Ran `npm --prefix client run build` (`vite build`): **passed** in `2.05s` (`2335` modules; `dist/assets/index-B5C5VCWw.css` `52.43 kB`, `index-MtO7kViS.js` `678.98 kB`; informational `>500 kB` chunk-size advisory).
- **2026-12-26 (Enquiry Status Workflow Improvements — Backend, Socket.IO & Frontend):**
  - Updated `server/src/models/Enquiry.js` (`ALLOWED_ENQUIRY_TRANSITIONS`), `server/src/services/messageService.js` (auto `pending` → `responded` on first owner reply with atomic `findOneAndUpdate`, shared `emitEnquiryStatusUpdated`), `server/src/controllers/messageController.js`, `server/src/socket/socketServer.js`, and `server/src/controllers/enquiryController.js` (transition validation, closed immutability, concurrent conflict & `11000` → `409` handling, socket broadcasts).
  - Updated `client/src/utils/enquiryValidation.js` (`getAllowedOwnerStatusOptions`), `client/src/components/owner/OwnerEnquiriesSection.jsx` (real-time `enquiry:statusUpdated`, read-only closed lock, transition-filtered dropdown, `ConfirmDialog` before permanent close, external prop sync), `client/src/pages/MyEnquiriesPage.jsx` (real-time `enquiry:statusUpdated`, manual `Refresh`), and `client/src/pages/MessagesPage.jsx` (real-time status/lock updates, `ENQUIRY_CLOSED` error fallback).
  - Ran `npm --prefix server run check`: **passed** (exit code `0`, 55 JS files).
  - Ran `npm --prefix server test` (`node --test`): **26 suites, 83 tests, 83 passed, 0 failed, 0 skipped, 0 todo** (`13.02s`, 0 warnings). Added tests covering `pending` → `responded` auto-promotion on first owner reply (REST & Socket.IO), no promotion on renter message or duplicate retry, preserving `responded` on further messages, concurrent close race safety, `responded` → `pending` rejection (`409 INVALID_STATUS_TRANSITION`), closed enquiry immutability (`409 ENQUIRY_CLOSED`), `STATUS_CONFLICT`, `11000` → `409 ACTIVE_ENQUIRY_EXISTS`, and `enquiry:statusUpdated` room broadcasts.
  - Ran `enquiryValidation` helper check: **3/3 passed**.
  - Ran `npm --prefix client run lint` (`oxlint`): **0 warnings, 0 errors** (`277ms`, 61 files).
  - Ran `npm --prefix client run build` (`vite build`): **passed** in `2.42s` (`2335` modules; `dist/assets/index-NEX27USP.css` `52.47 kB`, `index-1YE6-LKM.js` `680.05 kB`; informational `>500 kB` chunk-size advisory).
  - Live two-user browser E2E testing of instant status/lock updates was **not** executed here.
- **2026-12-22 (`server/tests/authMiddleware.test.js` via `npm --prefix server test` / `node --test`):**
  - 3 suites, **14 tests, 14 passed, 0 failed** (`1.88s`) on Node `v22.18.0`.
  - Covered `normalizePrivateKey`, `extractBearerToken`, and `createVerifyFirebaseToken` integrated with Express + `errorHandler` (missing/malformed header `401`, valid token strips untrusted `role` claim, missing `uid` `401`, expired `401`, revoked `401`, invalid token `401`, unconfigured SDK `503`, unexpected error `500`).
  - Also ran `npm --prefix server run check` (`node --check` across all 11 server & test JS files): **passed** (exit code `0`).
- **2026-12-23 (`server/tests/userApi.test.js` + `authMiddleware.test.js` via `npm --prefix server test`):**
  - 6 suites, **24 tests, 24 passed, 0 failed** on Node `v22.18.0`.
  - Covered Mongoose `User` validation/defaults/`serializeUser`, `validateSyncBody`/`validateUpdateProfileBody` (whitelisting & blocking `role`/`status`/`firebaseUid`/`email`/NoSQL objects), `attachUser` (`401`/`404`/`403 ACCOUNT_SUSPENDED`), `requireRole` (`403 FORBIDDEN`/`403 ACCOUNT_SUSPENDED`), and Express HTTP flows for `POST /api/users/sync`, `GET /api/users/me`, `PATCH /api/users/me`.
  - Verified real `server/src/app.js` returns `401` for unauthenticated `GET /api/users/me`, `POST /api/users/sync`, and `PATCH /api/users/me`.
- **2026-12-26 (Phase 7, Step 2 — Vercel SPA Routing & Frontend Production Config):**
  - Created `client/vercel.json` with SPA rewrite `/(.*) -> /index.html` and verified valid JSON + rule via Node assertion check.
  - Updated `client/src/services/api.js` (`resolveApiBaseUrl`) and `client/src/services/socket.js` (`resolveSocketUrl`) to strip trailing slashes, preserve localhost defaults in development, and fail clearly in production when `VITE_API_BASE_URL` or `VITE_SOCKET_URL` is missing.
  - Ran Node ESM assertion check on `resolveApiBaseUrl()` and `resolveSocketUrl()`: **7/7 assertions passed**.
  - Ran `npm --prefix client run lint` (`oxlint`): **0 warnings, 0 errors** (`229ms`, 61 files).
  - Ran `npm --prefix client run build` (`vite build`): **passed** in `2.12s` (`2335` modules; `dist/assets/index-NEX27USP.css` `52.47 kB`, `index-BpvPRxxH.js` `676.09 kB`; informational `>500 kB` chunk-size advisory).
- **2026-12-26 (Phase 7, Step 1 — Backend Production Configuration Fixes):**
  - Updated `server/src/config/env.js` (`parseClientOrigins`), `server/src/middleware/errorHandler.js`, and `server/tests/securityHardening.test.js`.
  - Ran `npm --prefix server run check`: **passed** (exit code `0`, 55 JS files).
  - Ran `npm --prefix server test` (`node --test`): **26 suites, 80 tests, 80 passed, 0 failed, 0 skipped, 0 todo** (`18.37s`, 0 warnings). Added assertions covering trailing-slash `CLIENT_ORIGIN` normalization, comma-separated origins, preserved dev defaults, fail-fast missing/blank `CLIENT_ORIGIN` in production (both unit & subprocess), malformed JSON (`400 INVALID_JSON`, no stack trace), and oversized JSON (`413 PAYLOAD_TOO_LARGE`).
- **2026-12-25 (Phase 6 — Final Automated Verification):**
  - `npm --prefix server run check`: **passed** (exit code `0`, 55 JS files).
  - `npm --prefix server test` (`node --test`): **25 suites, 77 tests, 77 passed, 0 failed, 0 skipped, 0 todo** (`15.93s`, 0 warnings) across all 10 test files (`authMiddleware`, `userApi`, `listingApi`, `listingImages`, `favoriteApi`, `enquiryApi`, `messaging`, `securityHardening`, `reportApi`, `adminApi`).
  - `npm --prefix client run lint` (`oxlint`): **0 warnings, 0 errors** (`189ms`, 61 files, 104 rules).
  - `npm --prefix client run build` (`vite build`): **passed** in `2.21s` (`2335` modules; `dist/assets/index-NEX27USP.css` `52.47 kB`, `index-Dg1rKaNI.js` `675.31 kB`; informational `>500 kB` chunk-size advisory — code-splitting recommended for Phase 7).
  - Secret hygiene check: `0` matches for `CLOUDINARY_API_SECRET`, `FIREBASE_PRIVATE_KEY`, `MONGODB_URI`, or private key headers in `client/src/**`; `server/.env.example` contains variable names with blank values only; `git status --short` shows zero `.env` or credential files.
  - Gaps noted honestly: No automated frontend component/E2E test runner exists yet, and live browser testing remains blocked here (Chrome `DevToolsActivePort` unavailable).
- **2026-12-25 (Phase 6, Step 4 — Frontend Admin Dashboard UI):**
  - Ran `npm --prefix client run lint` (`oxlint`): **0 warnings, 0 errors** (`201ms`, 61 files).
  - Ran `npm --prefix client run build` (`vite build`): **passed** in `1.95s` (`2335` modules; `dist/assets/index-NEX27USP.css` `52.47 kB`, `index-Dg1rKaNI.js` `675.31 kB`; informational `>500 kB` chunk-size advisory — code-splitting planned in Phase 7).
  - Live browser E2E testing of `/admin` (responsive layouts, pagination, filters, confirmation dialogs, and admin vs non-admin route access) was **not** executed here (Chrome `DevToolsActivePort` unavailable).
- **2026-12-25 (Phase 6, Step 3 — Admin Backend APIs & CLI Promotion Script):**
  - Ran `npm --prefix server run check`: **passed** (exit code `0`, 55 JS files).
  - Ran `npm --prefix server test` (`node --test`): **25 suites, 77/77 passed, 0 failed** (`15.21s`, 0 warnings). Covered all 8 `/api/admin/*` endpoints, `401` unauthenticated, `403` renter/owner/suspended admin, `firebaseUid` omission across user & report payloads, stats aggregation, self-suspension (`400`) and other-admin suspension (`403`) blocks, immediate Socket.IO room disconnect on suspension, listing moderation & public visibility exclusion, permanent delete with Cloudinary cleanup, and report review/resolve/dismiss with `resolvedBy`.
  - Probed real `server/src/app.js`: all 8 `/api/admin/*` routes returned `401` unauthenticated.
  - Verified `npm --prefix server run admin:promote -- --email invalid-email` exited with code `1` and usage message without touching MongoDB.
  - Live promotion against MongoDB Atlas was **not** executed (left for the user to promote their chosen email locally).
- **2026-12-25 (Phase 6, Step 2 — Report Model, API & Listing Report Modal):**
  - Ran `npm --prefix server run check`: **passed** (exit code `0`, 50 JS files).
  - Ran `npm --prefix server test` (`node --test`): **23 suites, 73/73 passed, 0 failed** (`15.45s`, 0 warnings). Covered `Report` schema validation & partial unique open-report index, invalid target types/IDs/reasons/tampered fields/short `"other"` details (`400`), unauthenticated (`401`) & suspended (`403`) blocks, missing/hidden listing & missing user (`404`), self-report blocking for both listing and user (`400`), valid listing & user submissions (`201`), duplicate open report (`409`) & `11000` race handling.
  - Probed real `server/src/app.js`: `POST /api/reports` returned `401` with draft-7 `RateLimit` header.
  - Ran `npm --prefix client run lint` (`oxlint`): **0 warnings, 0 errors** (`292ms`, 57 files).
  - Ran `npm --prefix client run build` (`vite build`): **passed** in `2.36s` (`2331` modules; `dist/assets/index-n3Q_Vx1l.css` `51.53 kB`, `index-CdDRztdA.js` `641.18 kB`; informational `>500 kB` chunk-size advisory).
  - Live browser report dialog E2E was **not** executed here (Chrome `DevToolsActivePort` unavailable).
- **2026-12-25 (Phase 6, Step 1 — Security Hardening: Helmet, Rate Limiting & Trust Proxy):**
  - Installed `helmet` and `express-rate-limit` (`0` vulnerabilities) in `server/`.
  - Ran `npm --prefix server run check`: **passed** (exit code `0`, 45 JS files).
  - Ran `npm --prefix server test` (`node --test`): **21 suites, 69/69 passed, 0 failed** (`12.59s`). Covered Helmet headers (`x-content-type-options: nosniff`, `x-frame-options: SAMEORIGIN`, `cross-origin-resource-policy: cross-origin`, `x-powered-by` removed, `referrer-policy`), CORS allow/deny compatibility, `/api/health` skipped by limiter, `429` JSON envelope matching `errorHandler.js`, strict `POST /api/enquiries` `429` enforcement after 15 requests, production `trust proxy = 1` via isolated subprocess, and existing auth/listing/Cloudinary/favourites/enquiries/messaging/Socket.IO suites.
  - Caught & fixed 1 deprecation warning (`express-rate-limit` named import `{ rateLimit }`), re-ran `check` + `node --test server/tests/securityHardening.test.js` → **5/5 passed, 0 warnings** (`8.16s`).
  - Live Render production proxy headers remain to be re-verified after deployment (Phase 7).
- **2026-12-25 (Unread Count & Read-Status Sync Fix):**
  - Updated `messageService.js`, `socketServer.js`, `messageController.js`, `MessagesProvider.jsx`, `MessagesPage.jsx`, and `server/tests/messaging.test.js`.
  - Ran `npm --prefix server run check`: **passed** (exit code `0`).
  - Ran `npm --prefix server test` (`node --test`): **19 suites, 64/64 passed, 0 failed** (`6.94s`, 0 warnings). Verified authoritative `conversationUnreadCount` / `recipientUnreadCount` increments (`1 → 2`), single deduplicated `messages:read` targeting `enquiry:<id>` + both participants, `readAt` persisted on reload, and separate user unread isolation.
  - Ran `npm --prefix client run lint` (`oxlint`): **0 warnings, 0 errors** (`260ms`, 56 files).
  - Ran `npm --prefix client run build` (`vite build`): **passed** in `2.08s` (`2330` modules; `dist/assets/index-Bq_qvJ7J.css` `51.45 kB`, `index-2cTxj8A1.js` `634.97 kB`).
  - Live two-tab browser retesting was **not** executed here (Chrome `DevToolsActivePort` unavailable).
- **2026-12-25 (Phase 5, Task 2 — Real-Time Messaging with Socket.IO):**
  - Ran `npm --prefix server run check`: **passed** (exit code `0`, includes `Message.js`, `messageValidation.js`, `messageService.js`, `messageController.js`, `messageRoutes.js`, `socketServer.js`, `messaging.test.js`).
  - Ran `npm --prefix server test` (`node --test`): **19 suites, 64 tests, 64 passed, 0 failed** (`6.32s`, 0 warnings). Covered `Message` schema/indexes (unique partial `clientMessageId`), `messageValidation` (empty/max-length/spoofed `senderId`/`recipientId` rejection), serializer PII stripping, REST `401`/`403` (admin/suspended/non-participant), chronological paginated history, closed enquiry readable vs write-blocked (`403 ENQUIRY_CLOSED`), persist-before-broadcast ordering, duplicate `clientMessageId` suppression, unread counts + mark-read emission, and Socket.IO handshake auth (`AUTH_MISSING_TOKEN`, `AUTH_INVALID_TOKEN`, `ACCOUNT_SUSPENDED`, `FORBIDDEN`, valid owner).
  - Probed real `server/src/app.js`: all 5 `/api/messages/*` routes returned `401` unauthenticated.
  - Ran `npm --prefix client run lint` (`oxlint`): initially reported 1 `react(set-state-in-effect)` warning in `MessagesProvider.jsx`; refactored initial unread hydration to inline async function with cancellation guard and re-ran → **0 warnings, 0 errors** (`141ms`, 56 files).
  - Ran `npm --prefix client run build` (`vite build`): **passed** in `1.63s` (`2330` modules; `dist/assets/index-Bq_qvJ7J.css` `51.45 kB`, `index-BkMCkxT5.js` `633.89 kB`; informational `>500 kB` chunk-size advisory).
  - Ran Node ESM assertion check on `client/src/utils/messageValidation.js`: **7/7 assertions passed**.
  - Live two-tab Socket.IO browser messaging E2E against MongoDB Atlas was **not** executed here (Chrome `DevToolsActivePort` unavailable).
- **2026-12-25 (Phase 5, Task 1 — Enquiry System Full Stack):**
  - Ran `npm --prefix server run check`: **passed** (exit code `0`, includes `Enquiry.js`, `enquiryValidation.js`, `enquiryController.js`, `enquiryRoutes.js`, `enquiryApi.test.js`).
  - Ran `npm --prefix server test` (`node --test`): **16 suites, 57 tests, 57 passed, 0 failed** (`6.35s`, 0 warnings). Covered `Enquiry` schema defaults/enum/partial unique index, `enquiryValidation` allowlist & tampering rejection, participant PII stripping, renter/owner/suspended RBAC (`401`/`403`), hidden listing rejection (`404`), duplicate active enquiry prevention (`409` + concurrent `11000` race), re-enquiring allowed after `closed`, owner status updates (`pending` → `responded` → `closed`) with optional `ownerResponse`, strict owner isolation, deleted listing handling, and verifying `Listing.availabilityStatus` never changes.
  - Probed real `server/src/app.js`: `POST /api/enquiries`, `GET /api/enquiries/sent`, `GET /api/enquiries/received`, and `PATCH /api/enquiries/:id/status` all returned `401` unauthenticated.
  - Ran `npm --prefix client run lint` (`oxlint`): **0 warnings, 0 errors** (`194ms`, 51 files).
  - Ran `npm --prefix client run build` (`vite build`): **passed** in `2.08s` (`2295` modules; `dist/assets/index-CUoVwUJd.css` `49.46 kB`, `index-Ce00lALc.js` `569.63 kB`; informational `>500 kB` chunk-size advisory).
  - Ran Node ESM assertion check on `client/src/utils/enquiryValidation.js`: **10/10 assertions passed**.
  - Live browser E2E enquiry submission and owner response flow was **not** executed here (Chrome `DevToolsActivePort` unavailable).
- **2026-12-25 (Phase 4, Task 3 — Favourites Full Stack):**
  - Ran `npm --prefix server run check`: **passed** (exit code `0`, includes `Favorite.js`, `favoriteController.js`, `favoriteRoutes.js`, `favoriteApi.test.js`).
  - Ran `npm --prefix server test` (`node --test`): **14 suites, 51 tests, 51 passed, 0 failed** (`5.11s`, 0 warnings). Covered `Favorite` schema validation & unique `{ userId: 1, listingId: 1 }` index, `serializeFavorite` (active/hidden/deleted + no owner PII leak), `401` unauthenticated, `403` owner/admin/suspended, per-user isolation, `400` invalid ObjectId & limit, `404` missing/hidden/removed on save, `409` duplicate + concurrent `11000` race, saving active `occupied` listing, and removing deleted listing from own favourites.
  - *Initial test bug caught & fixed:* `favoriteApi.test.js` passed `verifyIdToken` instead of `verifyToken` to `createVerifyFirebaseToken()`, causing the real Firebase Admin SDK to reject stub tokens with `401`; corrected option name and re-ran to `51/51`.
  - Probed real `server/src/app.js`: `GET /api/favorites`, `GET /api/favorites/ids`, `POST /api/favorites/:id`, and `DELETE /api/favorites/:id` all returned `401` unauthenticated.
  - Ran `npm --prefix client run lint` (`oxlint`): **0 warnings, 0 errors** (`205ms`, 47 files).
  - Ran `npm --prefix client run build` (`vite build`): **passed** in `4.34s` (`2291` modules; `dist/assets/index-5TUFKQIs.css` `48.02 kB`, `index-CVy-enfM.js` `545.18 kB`; informational `>500 kB` chunk-size advisory).
  - Ran Node ESM assertion check on `client/src/utils/favoriteValidation.js`: **12/12 assertions passed**.
  - Live browser E2E favourite persistence across reload was **not** executed here (Chrome `DevToolsActivePort` unavailable).
- **2026-12-25 (Demo Discovery Seed Script & Live `GET /api/listings` Verification):**
  - Ran `npm --prefix server run check`: **passed** (exit code `0`, includes `src/scripts/seedDemoListings.js`).
  - Ran `npm --prefix server run seed:demo:status`: connected to MongoDB `roomdekho`; found `1` active owner, `1` active renter, `1` real existing listing, `0` demo listings.
  - Ran `npm --prefix server run seed:demo:dry-run`: validated all 15 payloads via `validateCreateListingBody()` (`wouldInsertCount: 15`, `alreadyPresentDemoCount: 0`).
  - Ran `npm --prefix server run seed:demo` (1st run): **Inserted: 15, Skipped: 0, Owners used: 1, Real listings untouched: 1**.
  - Ran `npm --prefix server run seed:demo` (2nd run — idempotency): **Inserted: 0, Skipped: 15, Real listings untouched: 1**.
  - Probed real `server/src/app.js` against live MongoDB Atlas (`GET /api/listings`, 18 queries): all returned HTTP `200`:
    - Pagination (`limit=9`): `page=1` → 9 items, `page=2` → 7 items (`total: 16`, `totalPages: 2`).
    - Cities: Indore `6` (1 real + 5 demo), Bhopal `5`, Ujjain `5`.
    - Categories: `room` `5`, `pg` `4`, `flat` `4`, `apartment` `3`.
    - Rent range (`minRent=3000&maxRent=15000`): `16` total.
    - Facilities: `wifi,ac` `8`, `kitchen,parking` `7`, `laundry,furnished` `5`.
    - Availability: `available` `12`, `occupied` `2`, `paused` `2`.
    - Sorting: `price_asc` → `[3200, 3800, 4500]`, `price_desc` → `[14800, 13500, 12500]`.
  - `--clean` was **not** executed against the live DB so demo listings remain available for discovery testing.
- **2026-12-24 (Phase 4, Task 2 — Live Listing Discovery):**
  - Ran `npm --prefix server run check` & `npm --prefix server test`: **12 suites, 45/45 passed, 0 failed** (`6.66s`, 0 warnings).
  - Ran `npm --prefix client run lint` (`oxlint`): **0 warnings, 0 errors** (`189ms`, 42 files).
  - Ran `npm --prefix client run build` (`vite build`): **passed** in `2.72s` (`2286` modules; `dist/assets/index-CfUG9wIH.css` `46.73 kB`, `index-Asp_7pHM.js` `533.02 kB`).
  - Live interactive browser verification against MongoDB Atlas was **not** executed here (Chrome `DevToolsActivePort` unavailable).
- **2026-12-24 (Phase 4, Task 1 — Standalone `/listings/:id` Detail Page):**
  - Ran `npm --prefix client run lint` (`oxlint`): **0 warnings, 0 errors** (`174ms`, 42 files).
  - Ran `npm --prefix client run build` (`vite build`): **passed** in `3.08s` (`2286` modules; `dist/assets/index-DTolNMdi.css` `46.55 kB`, `index-g8xlCpze.js` `525.21 kB`).
  - Live browser rendering of `/listings/:id` against a real MongoDB listing was **not** executed here (requires live running server/client; Chrome `DevToolsActivePort` unavailable).
- **2026-12-24 (Phase 3, Step 4 — Frontend Multi-Image Upload & Gallery UI):**
  - Ran `npm --prefix client run lint` (`oxlint`): **0 warnings, 0 errors** (`126ms`, 41 files).
  - Ran `npm --prefix client run build` (`vite build`): **passed** in `1.90s` (`2285` modules; `dist/assets/index-CJMSvVGi.css` `45.56 kB`, `index-Bt5xFePt.js` `512.16 kB`).
  - Ran Node ESM assertion check on `validateSelectedImages()` and `getListingImageUrls()`: **10/10 assertions passed**.
  - Live browser upload/remove against Cloudinary cloud API was **not** executed here.
- **2026-12-24 (Phase 3, Step 3 — Cloudinary Listing Image Integration):**
  - Ran `npm --prefix server run check`: **passed** (exit code `0` across all 26 JS files).
  - Ran `npm --prefix server test` (`node --test`): **12 suites, 45 tests, 45 passed, 0 failed** (`7.72s`, 0 warnings). Covered magic-byte JPEG/PNG/WebP check, `cloudinaryService` mock upload/batch delete, pre-upload auth/owner checks (`401`/`403`), bad MIME/spoofed bytes/`>5 MB`/`>8` total (`400`), multi-image upload persisting URLs+`publicId`s, DB-write rollback cleanup, single-image removal (`400` URL rejected, `403` wrong owner, `404` foreign `publicId`, `200` owner remove), and automatic cleanup on `DELETE /api/listings/:id`.
  - Probed real `server/src/app.js`: `POST` and `DELETE /api/listings/:id/images` both returned `401` unauthenticated.
  - Verified `0` `CLOUDINARY` references in `client/src/**` and `client/.env.example`.
  - Ran `npm --prefix client run build`: **passed** in `2.40s` (`2284` modules; `dist/assets/index-CWsfjFlt.css` `44.60 kB`, `index-acoEH02T.js` `503.95 kB`).
  - Live upload/delete against Cloudinary cloud servers was **not** executed in automated tests (mocked SDK used).
- **2026-12-24 (Phase 3, Step 2 — Frontend Listing Management):**
  - Ran `npm --prefix client run lint` (`oxlint`): initially reported 2 `react(set-state-in-effect)` warnings in `OwnerDashboardPage.jsx` and `EditListingPage.jsx`; refactored initial fetch effects with cancellation guards and re-ran → **0 warnings, 0 errors** (`60ms`, 40 files).
  - Ran `npm --prefix client run build` (`vite build`): **passed** in `1.77s` (`2284` modules; `dist/assets/index-CWsfjFlt.css` `44.60 kB`, `index-acoEH02T.js` `503.95 kB`; Vite emitted an informational `>500 kB` chunk-size advisory — code-splitting planned for Phase 7).
  - Ran Node ESM assertion check on `client/src/utils/listingValidation.js`: **12/12 assertions passed**.
  - Live browser E2E owner dashboard CRUD against MongoDB Atlas was **not** executed (requires running both servers with interactive owner login; Chrome `DevToolsActivePort` remains unavailable).
- **2026-12-24 (Phase 3, Step 1 — Backend Room Listing Management):**
  - Ran `npm --prefix server run check`: **passed** (exit code `0` across all 22 JS files).
  - Ran `npm --prefix server test` (`node --test`): **9 suites, 36 tests, 36 passed, 0 failed** (`3.75s`, 0 warnings). Covered `Listing` schema validation/defaults/`serializeListing`, `listingValidation` (dedupe, forbidden/unknown fields, partial location updates, ReDoS-safe query parsing), public `GET /api/listings` (active-only, filter, sort, pagination), `GET /api/listings/:id` (`400`/`404` hidden/removed), `GET /api/listings/mine`, `POST` (`401`/`403` renter/suspended/`400` tampering/`201` server `ownerId`), `PATCH` + `/availability` (strict ownership `403`), and `DELETE` (strict ownership `403`).
  - *Initial test bug caught & fixed:* In-memory stub `matchesFilter` treated Mongoose `ObjectId` as an operator object; fixed by checking `!(cond instanceof mongoose.Types.ObjectId)`.
  - Probed real `server/src/app.js`: `/mine`, `POST`, `PATCH`, `/availability`, and `DELETE` returned `401`; `GET /api/listings/bad-id` returned `400`.
  - Live MongoDB Atlas CRUD persistence and Cloudinary uploads were **not** tested in this step.
- **2026-12-23 (Phase 2, Step 4 — Frontend Firebase Auth):**
  - Ran `npm --prefix client run lint` (`oxlint`): **0 warnings, 0 errors** (`110ms`, 34 files).
  - Ran `npm --prefix client run build` (`vite build`): **passed** in `2.07s` (`2276` modules transformed; `dist/assets/index-eI-8BUg3.css` `43.70 kB`, `index-CULwWVJx.js` `472.52 kB`).
  - Ran Node ESM assertion check on `client/src/utils/authValidation.js`: **15/15 assertions passed**.
  - Live end-to-end Firebase sign-up/login/logout/MongoDB sync was **not** executed (`client/.env` not configured yet; browser checks also blocked on Chrome `DevToolsActivePort`).

## 5. Bugs Discovered & Fixed
- **Lint warning (`react(purity)`):** `Footer.jsx` called `new Date().getFullYear()` inside component render. **Fix:** moved `CURRENT_YEAR` to module scope; re-ran `oxlint` with 0 warnings/0 errors.
- **Duplicate Tailwind utility:** `ListingCard.jsx` had `mt-auto` and `mt-4` on the same footer row. **Fix:** replaced with `mb-4` on the facilities list above and `mt-auto` on the card footer row.
- **Button contrast collision (`Button.jsx` / `HomePage.jsx`):** Owner Callout `"List your property"` used default `variant="primary"` (`bg-brand-600 text-white`) plus `className="bg-white text-brand-900 ..."`. In compiled Tailwind v4 CSS, `.text-white` appeared after `.text-brand-900` (index `24320` vs `23684`), producing white text on a white background. **Fix:** added explicit `variant="inverted"` in `Button.jsx` and switched `HomePage.jsx` to use it.
- **Hero `360px` mobile layout (`HomePage.jsx`):** Eyebrow badge used `rounded-full` when wrapping onto 2 lines, and the overlaid `"Transparent Rent & Deposit"` bar truncated beside the `"Guest friendly"` badge inside ~256px inner width. **Fix:** changed badge to `rounded-2xl sm:rounded-full` and stacked the info bar below the image on `< sm` (`sm:absolute` on tablet/desktop).
- **Drawer max-width safety (`Navbar.jsx`, `ListingsPage.jsx`):** Added `max-w-none` on side `<dialog>` drawers so UA default dialog `max-width` cannot cap layout under narrow viewports or zoomed text.

## 6. Features Not Yet Tested
- **Live browser verification (blocked — Chrome `DevToolsActivePort` unavailable):**
  - Rendered visual/responsive layout and `scrollWidth <= clientWidth` checks at `360px`, `768px`, and `1280px` on `/` and `/listings`.
  - Live browser console error/warning check and network image loading check (`naturalWidth > 0`).
  - Live interactive click-through of navbar/mobile drawer, hash anchors, hero `SearchBar`, category/budget/availability filters, sorting dropdown, empty state reset, `Preview details` dialog, `NoticeDialog` triggers, and 404 route.
- All backend, auth, CRUD, discovery API, enquiry, messaging, admin, and deployment features (Phases 2–7, not yet implemented).
