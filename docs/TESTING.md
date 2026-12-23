# RoomDekho — Testing Strategy & Results

**Status:** Phase 1 & Phase 2 Code Verified (Server Tests 24/24, Client Lint/Build Passed); Live E2E Auth Pending `client/.env`  
**Last Updated:** 2026-12-23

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
| T-301 | 3 | Listing CRUD | Owner creates listing with multiple photos | Saved in MongoDB with Cloudinary URLs | Not run | Planned |
| T-302 | 3 | Ownership | Owner A tries to edit/delete Owner B's listing | Returns `403 Forbidden` | Not run | Planned |
| T-303 | 3 | Availability | Owner toggles `available` → `occupied` → `paused` | Status persists; public list respects it | Not run | Planned |
| T-304 | 3 | Upload Security | Upload unsupported MIME type or oversized file | Rejected with `400 Bad Request` | Not run | Planned |
| T-401 | 4 | Public Browse | Guest searches city/locality, filters, sorts | Returns matching active listings; URL synced | Not run | Planned |
| T-402 | 4 | Favourites | Guest clicks Save Favourite | Redirects to login | Not run | Planned |
| T-403 | 4 | Favourites | Logged-in renter saves & removes favourite | Persists across page reloads | Not run | Planned |
| T-501 | 5 | Enquiries | Renter sends enquiry for available listing | Enquiry saved; listing stays `available` | Not run | Planned |
| T-502 | 5 | Enquiries | Owner updates enquiry status (`replied`/`closed`) | Status persists; availability unchanged | Not run | Planned |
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
- **2026-12-22 (`server/tests/authMiddleware.test.js` via `npm --prefix server test` / `node --test`):**
  - 3 suites, **14 tests, 14 passed, 0 failed** (`1.88s`) on Node `v22.18.0`.
  - Covered `normalizePrivateKey`, `extractBearerToken`, and `createVerifyFirebaseToken` integrated with Express + `errorHandler` (missing/malformed header `401`, valid token strips untrusted `role` claim, missing `uid` `401`, expired `401`, revoked `401`, invalid token `401`, unconfigured SDK `503`, unexpected error `500`).
  - Also ran `npm --prefix server run check` (`node --check` across all 11 server & test JS files): **passed** (exit code `0`).
- **2026-12-23 (`server/tests/userApi.test.js` + `authMiddleware.test.js` via `npm --prefix server test`):**
  - 6 suites, **24 tests, 24 passed, 0 failed** on Node `v22.18.0`.
  - Covered Mongoose `User` validation/defaults/`serializeUser`, `validateSyncBody`/`validateUpdateProfileBody` (whitelisting & blocking `role`/`status`/`firebaseUid`/`email`/NoSQL objects), `attachUser` (`401`/`404`/`403 ACCOUNT_SUSPENDED`), `requireRole` (`403 FORBIDDEN`/`403 ACCOUNT_SUSPENDED`), and Express HTTP flows for `POST /api/users/sync`, `GET /api/users/me`, `PATCH /api/users/me`.
  - Verified real `server/src/app.js` returns `401` for unauthenticated `GET /api/users/me`, `POST /api/users/sync`, and `PATCH /api/users/me`.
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
