# RoomDekho

An enquiry-based room and rental accommodation marketplace connecting renters directly with property owners.

> **Project Status:** **Phases 1–6 Complete & Verified** (`80/80` backend tests across `26` suites, `55` JS files syntax-checked, `oxlint` `0` warnings/`0` errors across `61` frontend files, production Vite build passing). **Phase 7** (Deployment Preparation) is in progress — live deployment to Render + Vercel pending.

---

## Overview

RoomDekho helps renters discover **individual rooms**, **PG accommodations**, **flats**, and **apartments** without needing to log in just to browse. Logged-in renters can save favourites, submit enquiries, chat in real time with owners via Socket.IO, and report suspicious listings or users. Property owners can publish and manage their listings with multiple Cloudinary-hosted photos and manually control room availability. Admins oversee users, listings, and moderation reports from a protected console.

The MVP strictly follows an **enquiry-based model** — **no online payments** and **no automatic booking confirmation**. Enquiries never alter a listing's `availabilityStatus`; owners update availability manually.

## Implemented Features

- **Public & Renters:** Guest browsing, live MongoDB-backed search by city/locality/keyword, multi-facet filtering (category, rent range, facilities, availability), sorting (`newest`, `price_asc`, `price_desc`), pagination, standalone listing detail page (`/listings/:id`) with image gallery & lightbox, favourites (`/favorites`), enquiries (`/enquiries`), real-time Socket.IO messaging (`/messages`, unread counts, read ticks, closed-enquiry lock), and moderation reporting.
- **Property Owners:** Protected Owner Dashboard (`/owner/dashboard`), create/edit/delete own listings with multi-image Cloudinary uploads (`JPEG`/`PNG`/`WebP`, `<=5 MB`, `<=8` photos, magic-byte validation, automatic cleanup), manual availability controls (`available` / `occupied` / `paused`), incoming enquiry management (`pending` / `responded` / `closed` + optional response note), and real-time renter chat.
- **Admins:** Strictly protected `/admin` console (live overview KPIs, user search/filter + suspend/reactivate with immediate Socket.IO session revocation, listing moderation `active`/`hidden`/`removed` + permanent delete with Cloudinary cleanup, and report review/resolution/dismissal). Admin promotion is CLI-only (`npm --prefix server run admin:promote -- --email <email>`).
- **Security:** Firebase Authentication + Firebase Admin SDK verification (`checkRevoked: true`), MongoDB-authoritative RBAC (`renter`, `owner`, `admin`), strict input whitelisting, Helmet (`cross-origin` CORP), draft-7 `express-rate-limit` (general + strict write limiters), production `trust proxy = 1`, fail-fast production env validation (`CLIENT_ORIGIN`, `MONGODB_URI`, Firebase Admin, Cloudinary), malformed/oversized JSON error handling (`400`/`413`), and zero secret leakage in client bundles or admin payloads.

## Technology Stack

- **Frontend (`client/`):** React 19, Vite 8, Tailwind CSS v4, React Router 7, Lucide React, Firebase JS SDK, `socket.io-client`
- **Backend (`server/`):** Node.js (ESM), Express 5, Mongoose 9, Socket.IO, Firebase Admin SDK, Cloudinary, Multer, Helmet, `express-rate-limit`, `dotenv`, `cors`
- **Database:** MongoDB Atlas
- **Testing & Quality:** Node built-in test runner (`node --test`), `oxlint`
- **Hosting (Planned — Phase 7):** Vercel (frontend, with `client/vercel.json` SPA rewrite) + Render (backend)

## Architecture Summary

```text
Browser (React + Vite + Tailwind CSS — Vercel)
   ├── Firebase Auth (Client sign-in -> ID Token)
   ├── REST API + Bearer ID Token ──► Node.js + Express (Render)
   └── Socket.IO + ID Token       ◄─►   ├── Firebase Admin SDK
                                        ├── MongoDB Atlas (Mongoose)
                                        └── Cloudinary (Listing photos)
```

## Documentation Index

| Document | Purpose |
| --- | --- |
| [`docs/PRD.md`](./docs/PRD.md) | Product requirements, roles, business rules, MVP scope |
| [`docs/PROJECT_ARCHITECTURE.md`](./docs/PROJECT_ARCHITECTURE.md) | Tech stack, architecture & deployment diagrams |
| [`docs/SYSTEM_DESIGN.md`](./docs/SYSTEM_DESIGN.md) | User workflows, interaction diagrams & data flow |
| [`docs/UI_UX_DESIGN.md`](./docs/UI_UX_DESIGN.md) | Design direction, tokens, layouts & responsiveness |
| [`docs/DATABASE_SCHEMA.md`](./docs/DATABASE_SCHEMA.md) | MongoDB collections, indexes & access rules |
| [`docs/API_DOCUMENTATION.md`](./docs/API_DOCUMENTATION.md) | Implemented REST endpoints & Socket.IO events |
| [`docs/DEVELOPMENT_PHASES.md`](./docs/DEVELOPMENT_PHASES.md) | 7-phase roadmap & current status |
| [`docs/PROJECT_MEMORY.md`](./docs/PROJECT_MEMORY.md) | Living session continuity state |
| [`docs/TASK_TRACKER.md`](./docs/TASK_TRACKER.md) | Completed, active, pending & blocked task tracker |
| [`docs/TESTING.md`](./docs/TESTING.md) | Verification logs, automated test counts & manual checklists |
| [`docs/DEPLOYMENT.md`](./docs/DEPLOYMENT.md) | Local setup, env var names & Render + Vercel runbook |
| [`docs/SECURITY.md`](./docs/SECURITY.md) | Auth, RBAC, upload, rate-limit & secret rules |
| [`docs/DECISIONS.md`](./docs/DECISIONS.md) | Dated architectural & product decision log |
| [`docs/CHANGELOG.md`](./docs/CHANGELOG.md) | Chronological changelog |
| [`AGENTS.md`](./AGENTS.md) | Persistent instructions for AI development sessions |

## Local Setup & Commands

Copy `.env.example` to `.env` in both `server/` and `client/` and fill in your local credentials (never commit `.env` files).

### Backend (`server/`)
```bash
cd server
npm install
npm run dev      # Start Express + Socket.IO in watch mode (http://localhost:5000)
npm start        # Production start (node src/server.js)
npm run check    # Syntax check all 55 JS files
npm test         # Run all 26 suites / 80 automated tests
```

Utility scripts (run from repository root):
```bash
npm --prefix server run seed:demo:status              # Inspect owners, real & demo listings
npm --prefix server run seed:demo:dry-run             # Validate 15 demo listings without writing
npm --prefix server run seed:demo                     # Seed 15 idempotent demo listings
npm --prefix server run seed:demo:clean               # Remove only tagged demo listings
npm --prefix server run admin:promote -- --email <email>  # Promote an existing user to admin
```

### Frontend (`client/`)
```bash
cd client
npm install
npm run dev      # Start Vite dev server (http://localhost:5173)
npm run lint     # Run oxlint across 61 files
npm run build    # Production bundle into client/dist/
npm run preview  # Preview production build locally
```

See [`docs/DEPLOYMENT.md`](./docs/DEPLOYMENT.md) for the Render + Vercel deployment procedure and required environment variable names.
