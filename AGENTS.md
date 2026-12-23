# AGENTS.md — Persistent Instructions for AI Sessions

This file defines mandatory rules for every future AI development session on **RoomDekho**.

## 1. Session Startup Protocol (Mandatory)
Before modifying any code or documentation:
1. Read [`docs/PROJECT_MEMORY.md`](./docs/PROJECT_MEMORY.md).
2. Read [`docs/DEVELOPMENT_PHASES.md`](./docs/DEVELOPMENT_PHASES.md) and [`docs/TASK_TRACKER.md`](./docs/TASK_TRACKER.md).
3. Read the relevant domain docs for your task (e.g., `UI_UX_DESIGN.md`, `DATABASE_SCHEMA.md`, `API_DOCUMENTATION.md`, `SECURITY.md`).
4. Inspect the actual files in the workspace to verify current implementation state — never assume docs alone prove code exists.

## 2. Non-Negotiable Architecture & Business Rules
- **Tech stack:** React + Vite + Tailwind CSS (`client/`), Node.js + Express + Mongoose + Socket.IO (`server/`), MongoDB Atlas, Firebase Auth + Firebase Admin SDK, Cloudinary, HTML5 Geolocation API, Vercel + Render.
- **No competing auth:** Firebase Authentication is the sole identity provider. Express verifies Firebase ID tokens via Firebase Admin SDK. MongoDB stores user profiles and roles (`renter`, `owner`, `admin`).
- **No self-escalation:** Clients must never assign or modify `role` to `admin` or alter account `status`.
- **Ownership enforcement:** Owners can edit, delete, or update availability **only** for their own listings. Admin routes require server-verified `admin` role.
- **No payments / no booking engine:** RoomDekho MVP is strictly enquiry-based. Do not add payment gateways or automatic booking confirmation flows.
- **Manual availability invariant:** Enquiries must **never** automatically change a listing's `availabilityStatus`. Owners toggle availability manually.
- **Public browsing:** Guest users must be able to browse, search, filter, sort, and view listing details without logging in.
- **Sequential phases:** Work strictly one phase at a time (Phases 1–7). Do not jump ahead and build multiple phases at once. Verify each phase before advancing.

## 3. Code Quality Rules
- Keep clean separation of concerns and reusable components.
- Validate all inputs on both client and server.
- Whitelist allowed fields on create/update (no raw `req.body` into Mongoose writes).
- Handle loading, empty, and error states gracefully.
- Avoid unnecessary dependencies and avoid destructive changes without explicit user confirmation.
- Preserve existing working features.

## 4. Documentation Synchronization Rules (Mandatory)
1. Describe the **actual** implementation — clearly distinguish `Planned`, `In Progress`, `Implemented`, `Tested`, and `Deployed`.
2. After every meaningful task, update the relevant spec docs.
3. After completing a phase, update `PROJECT_MEMORY.md`, `DEVELOPMENT_PHASES.md`, `TASK_TRACKER.md`, `TESTING.md`, and `CHANGELOG.md`.
4. If a technical or product decision changes, update all affected docs and log the reason in `docs/DECISIONS.md`.
5. Never mark a test as passed unless you actually executed it.
6. Never claim a feature is complete just because its UI exists.
7. Never store credentials, private keys, passwords, or secret tokens in documentation or committed files — environment variable **names** only.
8. Keep `docs/PROJECT_MEMORY.md` concise and accurate so a new session can resume immediately.
9. Before finishing any task, explicitly report **which documentation files were updated**.

## 5. Repo Note
The permanent Git repository root is `c:\Users\Lenovo\Desktop\RoomDekho`. All project files (`docs/`, `client/`, `server/`, `README.md`, `AGENTS.md`) live directly under this root. Do not move or reinitialize `.git` without user confirmation.
