# RoomDekho — Architectural & Product Decisions Log

Dated record of key technical and functional decisions and the reasoning behind them.

---

## 2026-12-19 — D-001: Enquiry-Based MVP (No Payments / No Booking Engine)
- **Decision:** RoomDekho MVP operates strictly on an enquiry-based model. Online payments and automatic booking confirmation are excluded. Enquiries never automatically alter listing availability; owners update availability manually.
- **Reason:** Confirmed core product requirement; reduces regulatory/payment complexity and focuses MVP on fast discovery, trust, and direct renter–owner communication.

## 2026-12-19 — D-002: Firebase Authentication + MongoDB Profiles/Roles
- **Decision:** Use Firebase Authentication exclusively on the client and verify Firebase ID tokens via Firebase Admin SDK in Express. Store user profiles, roles (`renter`, `owner`, `admin`), and suspension status in MongoDB. No competing password/JWT authentication system.
- **Reason:** Eliminates duplicate credential management, provides reliable token verification, and keeps application RBAC strictly server-authoritative in MongoDB.

## 2026-12-19 — D-003: Separate `client/` and `server/` Directories Inside `RoomDekho/`
- **Decision:** Organize the application into `RoomDekho/client/` (React + Vite + Tailwind CSS) and `RoomDekho/server/` (Node.js + Express + Mongoose + Socket.IO).
- **Reason:** Clean separation of concerns, independent `package.json` dependency trees, and straightforward deployment root mapping for Vercel (`client`) and Render (`server`).

## 2026-12-19 — D-004: Backend-Mediated Cloudinary Image Uploads
- **Decision:** Plan to upload listing photographs through Express (`multer` memory storage with MIME/size validation) to Cloudinary SDK, persisting both `url` and `publicId` in MongoDB.
- **Reason:** Centralizes security validation (MIME type, size, count, owner auth) on the server and ensures reliable deletion/cleanup of Cloudinary assets when listings are edited or removed.

## 2026-12-19 — D-005: Minimal Express Auth Foundation Pulled Into Phase 2
- **Decision:** While full backend CRUD happens in Phase 3, Phase 2 will include a minimal Express + Firebase Admin SDK auth middleware and MongoDB user sync endpoint (`/api/users/sync`, `/api/users/me`).
- **Reason:** Ensures role-based access and Firebase token verification are real and testable immediately in Phase 2 rather than temporarily mocked on the client.

## 2026-12-19 — D-006: Documentation-First Workflow & Mandatory Synchronization
- **Decision:** Establish all 16 documentation files (`docs/*`, `README.md`, `AGENTS.md`) before writing application code and keep them synchronized after every meaningful task and phase.
- **Reason:** Preserves continuity across AI/developer sessions, prevents doc drift, and ensures implemented vs planned status stays honest.

## 2026-12-19 — D-007: Tailwind-Compatible Visual Direction (Warm Teal + Slate)
- **Decision:** Adopt a clean teal primary (`#0F766E`) paired with warm slate neutrals (`#F8FAFC` background, `#0F172A` text), subtle amber highlights, and `Inter` / `Plus Jakarta Sans` typography.
- **Reason:** Conveys housing trustworthiness, high readability for Indian rental prices/details, and clean mobile-first contrast without looking like a cluttered classifieds site.

## 2026-12-19 — D-008: Flag Parent Git Repository Root for Confirmation *(Superseded by D-009)*
- **Decision:** Record that `.git` currently lives in `c:\Users\Lenovo\Desktop\RoomDekho` (one level above `RoomDekho/`). Do not restructure or move `.git` without user confirmation.
- **Reason:** Avoids destructive repository changes; clarifies deployment root paths before pushing or configuring Vercel/Render.

## 2026-12-19 — D-009: Normalize Repository Root & Archive Reference Files
- **Decision:** Keep `c:\Users\Lenovo\Desktop\RoomDekho` as the permanent Git repository root. Move all 16 documentation files from the nested `RoomDekho/RoomDekho/` folder into the root, archive `final room dekho.docx` and `final room dekho.pdf` into `docs/reference/`, and remove the empty nested folder after SHA-256 verification.
- **Reason:** Matches the existing `.git` root, eliminates double nesting (`RoomDekho/RoomDekho`), keeps original reference documents intact, and simplifies Vercel (`client`) and Render (`server`) root path configuration.

## 2026-12-25 — D-010: Enquiry Status Enum (`responded`) & Partial Unique Active Index
- **Decision:** Standardize `Enquiry.status` enum to `['pending', 'responded', 'closed']` (replacing earlier draft label `replied`) and enforce duplicate-active-enquiry prevention using a MongoDB partial unique index on `{ listingId: 1, renterId: 1 }` where `status` is in `['pending', 'responded']`.
- **Reason:** Aligns with explicit Phase 5 Task 1 specification, guarantees race-safe duplicate prevention while allowing a renter to submit a new enquiry after a prior one is closed, and preserves the manual availability invariant (`Listing.availabilityStatus` is never altered by enquiries).

## 2026-12-25 — D-011: Enquiry-as-Thread Messaging (No Duplicate `Conversation` Collection)
- **Decision:** Link `Message` documents directly to `enquiryId` (with server-derived `senderId`, `recipientId`, and optional `clientMessageId` for idempotency) instead of introducing a separate `Conversation` collection.
- **Reason:** Eliminates duplicate conversation records and keeps message authorization, history, unread counts, and closed-enquiry read-only enforcement strictly coupled to the existing `Enquiry` lifecycle.
