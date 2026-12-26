# RoomDekho — Development Phases Roadmap

**Current Phase:** Phase 7 — In Progress (Steps 1–3 Completed; Pre-Push Audit & Live Deployment Pending)  
**Overall Progress:** Phases 1–6 complete & verified (`80/80` backend tests, `0/0` lint, Vite build passing). Phase 7 prep complete.  
**Last Updated:** 2026-12-26

---

Development proceeds **sequentially**. Each phase must be implemented, verified, and documented before moving to the next.

## Phase Overview

| Phase | Title | Status |
| --- | --- | --- |
| **Phase 1** | Project setup, frontend foundation, homepage, navigation and responsive UI | Implemented (Build & Lint Passed; Browser Check Pending) |
| **Phase 2** | Firebase authentication, user profiles and role-based access | Implemented (Live E2E Test Pending `client/.env`) |
| **Phase 3** | Express backend, MongoDB integration and room listing CRUD | Implemented (Geolocation & Live E2E Pending) |
| **Phase 4** | Room discovery, search, filtering, sorting, room details and favourites | Implemented (Live Browser E2E Pending) |
| **Phase 5** | Enquiries, owner enquiry management, phone contact and real-time messaging | In Progress (Enquiries + Socket.IO Messaging Done; Phone Contact Pending) |
| **Phase 6** | Admin dashboard, reports, moderation and security | Complete & Verified (`77/77` → `80/80` backend tests, `0/0` lint, build passed) |
| **Phase 7** | Testing, bug fixing, documentation completion and deployment | In Progress (Steps 1–3 Completed; Deploy Pending) |

---

## Phase 1: Project Setup, Frontend Foundation, Homepage, Navigation & Responsive UI
- **Objectives:** Scaffold the React + Vite + Tailwind CSS frontend (`client/`), establish design tokens and reusable components, and build a polished responsive homepage, navigation bar, footer, and initial public browsing shell (clearly using sample placeholder data until Phase 3/4 backend integration).
- **Deliverables:**
  - `client/` initialized with Vite, React, React Router, Tailwind CSS, icon library (e.g., `lucide-react`).
  - Design tokens (`UI_UX_DESIGN.md`) configured in CSS/Tailwind.
  - Shared components (`Navbar`, `Footer`, `Button`, `Badge`, `ListingCard`, `SearchBar`, `EmptyState`, `SkeletonCard`).
  - Pages: `HomePage` (`/`), initial `ListingsPage` shell (`/listings`), `NotFoundPage` (`*`).
  - Clean `npm run build` and `npm run lint` passing.
  - Responsive verification across mobile (`360px`), tablet, and desktop.
- **Dependencies:** User approval of documentation baseline and Phase 1 plan.
- **Acceptance Criteria:** App runs locally with Vite, compiles cleanly with zero build errors, navigation works smoothly, homepage & listing cards render responsively with no horizontal overflow, and sample data is explicitly labeled as placeholder until backend hookup.

## Phase 2: Firebase Authentication, User Profiles & Role-Based Access
- **Objectives:** Integrate Firebase Authentication on the client and establish Firebase Admin SDK token verification + MongoDB user profile/role synchronization on the server foundation.
- **Deliverables:**
  - Firebase client config using `VITE_FIREBASE_*` environment variables.
  - Auth pages (`/login`, `/register`, `/onboarding`, `/profile`).
  - Role selection during onboarding (`renter` or `owner`; never `admin`).
  - Minimal Express auth foundation verifying Firebase ID tokens via Firebase Admin SDK (`authenticate`, `requireRole` middleware) and syncing `User` records in MongoDB. *(Note: Full Express CRUD arrives in Phase 3; Phase 2 delivers the auth verification bridge so role-based access is real, not mocked.)*
  - Client `AuthContext`, `ProtectedRoute`, `RoleRoute`, and auth redirect handling.
- **Dependencies:** Phase 1 complete; Firebase project & MongoDB Atlas credentials provided via `.env`.
- **Acceptance Criteria:** Users can sign up/log in/log out; missing/invalid tokens return `401`; non-admin cannot access `admin` role or routes; MongoDB stores user profile and role accurately; zero competing auth systems.

## Phase 3: Express Backend, MongoDB Integration & Room Listing CRUD
- **Objectives:** Complete the structured Express + Mongoose backend (`server/`), Cloudinary multi-image upload pipeline, HTML5 Geolocation opt-in capture, and owner listing management UI.
- **Deliverables:**
  - `server/` architecture (`config`, `models`, `controllers`, `services`, `middleware`, `routes`, `utils`).
  - `Listing` Mongoose schema with validation and indexes.
  - Cloudinary upload & cleanup service with MIME/size limits.
  - Listing CRUD APIs (`/api/listings` POST/PATCH/DELETE/availability/mine) enforcing strict ownership.
  - Owner Dashboard (`/owner/dashboard`), Create Listing (`/owner/listings/new`), Edit Listing (`/owner/listings/:id/edit`), and manual availability controls.
  - HTML5 Geolocation API button to capture optional property coordinates.
- **Dependencies:** Phase 2 complete; Cloudinary credentials configured.
- **Acceptance Criteria:** Owners can create, edit, delete, and toggle availability on **only their own** listings with multiple uploaded photos; attempting to edit another owner's listing returns `403`; deleted listings remove Cloudinary assets.

## Phase 4: Room Discovery, Search, Filtering, Sorting, Room Details & Favourites
- **Objectives:** Replace Phase 1 placeholder data with live MongoDB-backed public discovery, full listing details page, and renter favourites.
- **Deliverables:**
  - Live `GET /api/listings` with search (`city`, `locality`, keyword), filters (`category`, `minRent`, `maxRent`, `facilities`, `availability`), sort (`newest`, `price_asc`, `price_desc`), and pagination.
  - URL-synchronized filters and responsive filter drawer.
  - `ListingDetailPage` (`/listings/:id`) with photo gallery, facilities, rent/deposit breakdown, location info, and owner summary.
  - `Favorite` model, API (`/api/favorites`), heart toggle on cards/detail page, and `/favorites` page.
- **Dependencies:** Phase 3 complete.
- **Acceptance Criteria:** Guests can browse/search/filter/sort/view details without login; clicking Save Favourite while logged out redirects to login; authenticated renters can save/remove favourites persistently.

## Phase 5: Enquiries, Owner Enquiry Management, Phone Contact & Real-Time Messaging
- **Objectives:** Enable direct enquiry submission, owner enquiry management, phone contact links, and authenticated Socket.IO real-time messaging.
- **Deliverables:**
  - `Enquiry`, `Conversation`, and `Message` models + APIs.
  - Enquiry modal on listing details (`availabilityStatus` MUST remain unchanged).
  - Renter "My Enquiries" page (`/dashboard/enquiries`) and Owner "Incoming Enquiries" page (`/owner/enquiries`) with status updates.
  - Authenticated phone contact (`tel:`) action.
  - Socket.IO server with Firebase ID token handshake auth + participant-only rooms.
  - Two-pane responsive Messaging UI (`/messages`).
- **Dependencies:** Phase 4 complete.
- **Acceptance Criteria:** Enquiries persist and never alter listing availability; phone links render only when permitted/available; chat messages persist in MongoDB and deliver live only to authorized renter/owner participants.

## Phase 6: Admin Dashboard, Reports, Moderation & Security Hardening
- **Objectives:** Build user/listing reporting, strictly protected admin moderation tools, and harden application security.
- **Deliverables:**
  - `Report` model + `POST /api/reports` + report UI modal.
  - Admin APIs (`/api/admin/*`) and Admin Dashboard UI (`/admin/*`) for overview metrics, user suspension/activation, listing moderation/removal, and report resolution.
  - Security audit & hardening: Helmet, strict CORS allowlist, rate limiting, input sanitization/validation, upload validation, error masking in production, security review against `SECURITY.md`.
- **Dependencies:** Phase 5 complete.
- **Acceptance Criteria:** Non-admins receive `403` on all `/api/admin/*` routes; suspended users cannot perform protected actions; removed/hidden listings no longer appear publicly; rate limiting and Helmet headers verified.

## Phase 7: Testing, Bug Fixing, Documentation Completion & Deployment
- **Objectives:** Execute thorough manual & automated tests, fix defects, finalize documentation, and deploy to Vercel (frontend) + Render (backend).
- **Deliverables:**
  - Backend integration/unit tests and key frontend component/flow tests documented in `TESTING.md`.
  - Bug fixes and edge-case polish (empty/error states, accessibility pass, mobile responsiveness).
  - Complete deployment to Vercel and Render with production environment variables, CORS, and health check verified.
  - Final pass over all docs (`README.md`, `PROJECT_MEMORY.md`, `DEPLOYMENT.md`, `CHANGELOG.md`, etc.) with actual deployed URLs and verified test results.
- **Dependencies:** Phase 6 complete; Vercel, Render, MongoDB Atlas, Firebase, Cloudinary production accounts ready.
- **Acceptance Criteria:** All core user journeys verified against live deployment; no console/server errors in happy/error paths; documentation matches actual deployed system with zero secrets committed.
