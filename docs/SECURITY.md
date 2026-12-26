# RoomDekho — Security Guidelines

**Status:** Core Security Controls Implemented (`verifyFirebaseToken`, RBAC, Admin Guards, Live Suspension Socket Disconnect, Ownership Checks, Cloudinary Validation, Helmet, Rate Limiting & Production `trust proxy`)  
**Last Updated:** 2026-12-25

---

## 1. Authentication (Firebase Only)
- Firebase Authentication is the sole identity provider. No custom password hashing or competing JWT login system is implemented.
- Every protected Express endpoint and Socket.IO handshake verifies the Firebase ID token using **Firebase Admin SDK** (`admin.auth().verifyIdToken(token)`).
- Missing, malformed, or expired tokens always return `401 Unauthorized`.
- Suspended users (`user.status === "suspended"` in MongoDB) are rejected with `403 Forbidden` even if their Firebase token is valid.

## 2. Authorization & Role-Based Access Control (RBAC)
- Roles (`renter`, `owner`, `admin`) live in MongoDB and are loaded server-side after token verification.
- Client requests **cannot** assign `role: "admin"` during `/api/users/sync` or update `role` / `status` via `/api/users/me`.
- `admin` accounts are provisioned manually/out-of-band in MongoDB (never via a public signup route).
- Ownership checks run server-side on every listing edit/delete/availability route, enquiry response route, and conversation/message route.
- Frontend route guards exist purely for UX; backend middleware is the sole security boundary.

## 3. Input Validation & Sanitization
- Validate all REST request bodies, route params (including MongoDB `ObjectId` format), and query strings using a schema validator (e.g., `zod` or `express-validator`) before database operations.
- Explicitly whitelist allowed fields on create/update to prevent mass-assignment vulnerabilities (e.g., never pass raw `req.body` into Mongoose `.create()` or `.findByIdAndUpdate()`).
- Escape/sanitize user-generated text when displaying (React escapes by default; avoid `dangerouslySetInnerHTML`).
- Validate `page` and `limit` pagination parameters and cap maximum `limit`.
- Sanitize regex/search queries to prevent ReDoS or NoSQL operator injection (e.g., reject `$` / `.` operator keys in untrusted inputs).

## 4. Image Upload Security (Cloudinary)
- Enforce strict server-side MIME type allowlist (`image/jpeg`, `image/png`, `image/webp`).
- Enforce maximum file size per image (planned: `5 MB`) and maximum images per listing (planned: `8` images).
- Use `multer` memory storage; do not write untrusted uploads permanently to the local server filesystem.
- Store Cloudinary `publicId` alongside `url` so removed/deleted listings cleanly remove remote assets.
- Never trust client-supplied file extensions or URLs for deletion operations.

## 5. HTTP Security, CORS & Rate Limiting
- Apply **Helmet** (`helmet`) middleware on Express for standard security HTTP headers.
- Configure **CORS** with an explicit allowlist from environment variable (`CLIENT_ORIGIN`), never wildcard `*` when credentials/auth headers are used in production.
- Apply **rate limiting** (`express-rate-limit`):
  - General API limiter across `/api/*`.
  - Stricter limiters on sensitive write endpoints (`POST /api/users/sync`, `POST /api/enquiries`, `POST /api/reports`, `POST /api/listings`, message sending).
- Limit JSON body payload size (`express.json({ limit: "1mb" })`).
- Never expose stack traces, raw MongoDB errors, or internal keys in production error responses.

## 6. Real-Time Messaging Security (Socket.IO)
- Verify Firebase ID token during Socket.IO connection middleware (`io.use(...)`).
- Reject unauthenticated socket connections immediately.
- Verify user participation (`renterId` or `ownerId`) before allowing `conversation:join` or `message:send`.
- Validate message length and trim whitespace server-side.

## 7. Secret Management
- Never commit `.env` files, Firebase service account JSON files, MongoDB connection strings, or Cloudinary secrets to Git.
- Provide `.env.example` files containing **variable names only** (empty/placeholder values).
- Never print, log, or record secrets in documentation, `PROJECT_MEMORY.md`, or commit messages.
- Restrict MongoDB Atlas network access and use a least-privilege database user in production.
- Configure Vercel frontend variables using only public-safe `VITE_*` prefixes (never place server secrets in `VITE_*` variables).

## 8. Privacy Notes
- Do not publicly expose private owner email addresses or full exact home addresses on unauthenticated endpoints unless intentionally published.
- Phone numbers for direct owner contact (`tel:`) are displayed with clear owner consent rules (planned: visible to authenticated users on listing details).
- Browser geolocation (`HTML5 Geolocation API`) is strictly opt-in with explicit permission prompts.

## 9. Security Verification Checklist (To Be Verified in Phases 2–7)
- [x] Unauthenticated calls to protected endpoints return `401` *(Probed across users, listings, images, favorites, enquiries, messages, reports, and admin routes)*
- [x] Renter/owner/suspended calls to `/api/admin/*` return `403` *(Unit-tested in `adminApi.test.js`)*
- [x] Owner A cannot update/delete Owner B's listing (`403`) *(Unit-tested in `listingApi.test.js`)*
- [x] User cannot self-assign `admin` via `/api/users/sync` or `/api/users/me` *(Unit-tested in `userApi.test.js`; promotion restricted to local `promoteAdmin.js` CLI)*
- [x] Invalid file MIME types, spoofed magic bytes, oversized images (`>5 MB`), and `>8` images rejected *(Unit-tested in `listingImages.test.js`)*
- [x] Rate limiting returns `429` under burst testing *(Unit-tested in `securityHardening.test.js` on real `app.js`)*
- [x] Helmet security headers (`cross-origin` CORP) and strict CORS allowlist verified locally *(Production headers to be re-verified after Render deploy)*
- [ ] Zero secrets present in repository or Git history
