# RoomDekho

A modern, enquiry-based room and rental accommodation marketplace connecting renters directly with property owners.

> **Project Status:** **Phase 1 implemented** (`client/` frontend foundation with sample placeholder data; `oxlint` and `vite build` passed; browser responsive verification pending). Backend, Firebase Auth, MongoDB, and Phase 2+ are not started yet.

---

## Overview

RoomDekho helps renters discover **individual rooms**, **PG accommodations**, **flats**, and **apartments** without needing to log in just to browse. Logged-in renters can save favourites, contact owners by phone, send enquiries, and chat in real time. Property owners can publish and manage their listings with multiple photographs and manually control availability. Admins moderate listings, users, and reports.

The MVP strictly follows an **enquiry-based model** — no online payments and no automatic booking confirmation.

## Planned Core Features

- **Public & Renters:** Browse without login, search by city/locality, filter by rent/category/facilities, sort by price/newest, view detailed listings, save favourites, phone contact, send enquiries, real-time Socket.IO messaging, report suspicious listings/users.
- **Property Owners:** Owner dashboard, add/edit/delete own listings, multi-photo Cloudinary uploads, optional geolocation via HTML5 Geolocation API, manual availability toggles (`available` / `occupied` / `paused`), enquiry management, real-time chat.
- **Admins:** Protected admin dashboard, user/owner management, listing moderation/removal, and report resolution.

## Technology Stack

- **Frontend:** React.js + Vite, Tailwind CSS
- **Backend:** Node.js + Express.js
- **Database:** MongoDB Atlas + Mongoose
- **Authentication:** Firebase Authentication + Firebase Admin SDK
- **Image Storage:** Cloudinary
- **Real-Time Messaging:** Socket.IO
- **Location:** HTML5 Geolocation API
- **Deployment:** Vercel (frontend) + Render (backend)
- **Version Control:** Git + GitHub

## Architecture Summary

```text
Browser (React + Vite + Tailwind CSS)
   ├── Firebase Auth (Client sign-in -> ID Token)
   ├── REST API + Bearer ID Token ──► Node.js + Express (Render)
   └── Socket.IO + ID Token       ◄─►   ├── Firebase Admin SDK
                                        ├── MongoDB Atlas (Mongoose)
                                        └── Cloudinary (Listing photos)
```

For full diagrams and details, see [`docs/PROJECT_ARCHITECTURE.md`](./docs/PROJECT_ARCHITECTURE.md).

## Documentation Index

| Document | Purpose |
| --- | --- |
| [`docs/PRD.md`](./docs/PRD.md) | Product requirements, roles, business rules, MVP scope |
| [`docs/PROJECT_ARCHITECTURE.md`](./docs/PROJECT_ARCHITECTURE.md) | Tech stack, architecture & deployment diagrams |
| [`docs/SYSTEM_DESIGN.md`](./docs/SYSTEM_DESIGN.md) | User workflows, interaction diagrams & data flow |
| [`docs/UI_UX_DESIGN.md`](./docs/UI_UX_DESIGN.md) | Design direction, tokens, layouts & responsiveness |
| [`docs/DATABASE_SCHEMA.md`](./docs/DATABASE_SCHEMA.md) | Planned MongoDB collections, indexes & access rules |
| [`docs/API_DOCUMENTATION.md`](./docs/API_DOCUMENTATION.md) | Planned REST endpoints & Socket.IO events |
| [`docs/DEVELOPMENT_PHASES.md`](./docs/DEVELOPMENT_PHASES.md) | 7-phase roadmap & acceptance criteria |
| [`docs/PROJECT_MEMORY.md`](./docs/PROJECT_MEMORY.md) | Living session continuity state |
| [`docs/TASK_TRACKER.md`](./docs/TASK_TRACKER.md) | Checklists for completed, active, pending & blocked tasks |
| [`docs/TESTING.md`](./docs/TESTING.md) | Test plan, manual/automated logs & bugs |
| [`docs/DEPLOYMENT.md`](./docs/DEPLOYMENT.md) | Setup, env var names, Vercel + Render deployment |
| [`docs/SECURITY.md`](./docs/SECURITY.md) | Auth, RBAC, upload, rate-limit & secret rules |
| [`docs/DECISIONS.md`](./docs/DECISIONS.md) | Dated architectural & product decision log |
| [`docs/CHANGELOG.md`](./docs/CHANGELOG.md) | Session and phase changelog |
| [`AGENTS.md`](./AGENTS.md) | Persistent instructions for AI development sessions |
| `docs/reference/` | Preserved original reference files (`final room dekho.docx`, `final room dekho.pdf`) |

## Local Setup

### Frontend (`client/` — Phase 1 Implemented)
```bash
cd client
npm install
npm run dev      # Start Vite dev server
npm run lint     # Run oxlint
npm run build    # Build production bundle into client/dist/
```

Backend (`server/`) will be scaffolded starting in Phase 2/3. See [`docs/DEPLOYMENT.md`](./docs/DEPLOYMENT.md) for prerequisites and required environment variable names.

## Screenshots

*Screenshots will be added as UI phases are implemented and verified.*
