# RoomDekho — Product Requirements Document (PRD)

**Status:** Initial Planning Baseline (No application code implemented yet)  
**Last Updated:** 2026-12-19  
**Model:** Enquiry-based room and rental accommodation marketplace (MVP)

---

## 1. Project Overview & Problem Statement

Finding trustworthy rooms, PG accommodations, flats, and apartments is often fragmented across informal groups, outdated classifieds, and unverified brokers. Property owners simultaneously struggle to publish clean listings, manage availability, and handle prospective tenant enquiries in one place.

**RoomDekho** is a web-based room and rental accommodation marketplace that directly connects renters with property owners through structured listings, search/filter discovery, enquiries, phone contact, and real-time in-app messaging.

The initial MVP strictly uses an **enquiry-based model**. It does **not** include online payments or automatic booking confirmation.

## 2. Goals & Objectives

1. Enable anyone to browse and discover rental properties without creating an account.
2. Give renters structured tools to search, filter, sort, bookmark favourites, send enquiries, call owners, and chat in real time.
3. Give property owners a simple self-service dashboard to publish listings with multiple photos, update availability manually, and manage renter enquiries/chats.
4. Give administrators moderation controls to manage users/owners, review reports, and remove fake or inappropriate listings.
5. Maintain a secure, maintainable, responsive, and deployment-ready MERN + Firebase codebase with accurate living documentation.

## 3. Target Users & Roles

| Role | Identifier | Summary |
| --- | --- | --- |
| **Renter / User** | `renter` | Students, working professionals, and families looking for rooms, PGs, flats, or apartments. |
| **Property Owner** | `owner` | Individual landlords, PG operators, and flat owners listing and managing their own properties. |
| **Administrator** | `admin` | Platform moderators responsible for user governance, listing moderation, and report resolution. |

*(Unauthenticated visitors are treated as public guests with read-only browsing access.)*

## 4. Property Categories

- **Individual Room** (`room`)
- **PG Accommodation** (`pg`)
- **Flat** (`flat`)
- **Apartment** (`apartment`)

## 5. Functional Requirements

> **Implementation Status Legend:** `[Planned]` = specified, not built | `[In Progress]` = currently under development | `[Implemented]` = built in code | `[Tested]` = verified with executed tests | `[Deployed]` = live in production.

### 5.1 Public / Guest Access
- `[Planned]` FR-PUB-01: Browse active/available rental listings without logging in.
- `[Planned]` FR-PUB-02: View homepage with hero search, categories, featured listings, and clear calls to action.
- `[Planned]` FR-PUB-03: Search by city and locality, filter by rent, room type, and facilities, and sort by price and newest.
- `[Planned]` FR-PUB-04: View full listing detail pages (photo gallery, rent, deposit, location, facilities, description, availability, basic owner info).
- `[Planned]` FR-PUB-05: Prompt unauthenticated visitors to sign in when attempting protected actions (favourites, enquiries, chat, reporting, publishing).

### 5.2 Authentication & Profile (All Authenticated Roles)
- `[Planned]` FR-AUTH-01: Register and log in via Firebase Authentication (Email/Password; Google Sign-In optional if approved later).
- `[Planned]` FR-AUTH-02: Sync authenticated Firebase user profile and role (`renter` or `owner` at onboarding; `admin` assigned strictly out-of-band/by admin — never self-assignable) to MongoDB.
- `[Planned]` FR-AUTH-03: Express backend verifies Firebase ID tokens using Firebase Admin SDK for all protected REST endpoints and Socket.IO handshakes.
- `[Planned]` FR-AUTH-04: View and update own user profile (name, phone number, city, profile avatar).
- `[Planned]` FR-AUTH-05: No competing password/JWT authentication system.

### 5.3 Renter Features
- `[Planned]` FR-REN-01: Save and remove listings from personal favourites.
- `[Planned]` FR-REN-02: Contact owners by phone (`tel:` link with owner phone visibility rules).
- `[Planned]` FR-REN-03: Send enquiries to owners for a specific listing (with optional message and preferred move-in note).
- `[Planned]` FR-REN-04: View and track sent enquiries and their statuses.
- `[Planned]` FR-REN-05: Participate in real-time in-app chat with property owners linked to a listing/conversation.
- `[Planned]` FR-REN-06: Report suspicious/fake/inappropriate listings or users.

### 5.4 Property Owner Features
- `[Planned]` FR-OWN-01: Access a dedicated owner dashboard summarizing own listings, availability, and incoming enquiries.
- `[Planned]` FR-OWN-02: Create rental listings with title, category (`room` / `pg` / `flat` / `apartment`), rent, deposit, city, locality, address details, optional geolocation coordinates (via HTML5 Geolocation API), facilities, description, and multiple photographs (uploaded to Cloudinary).
- `[Planned]` FR-OWN-03: Edit and delete **only their own** listings.
- `[Planned]` FR-OWN-04: Manually toggle/update listing availability (`available`, `occupied`, `paused`).
- `[Planned]` FR-OWN-05: View, filter, and respond to incoming enquiries (status updates such as `pending`, `replied`, `closed`).
- `[Planned]` FR-OWN-06: Chat in real time with interested renters.

### 5.5 Admin Features
- `[Planned]` FR-ADM-01: Access a strictly protected admin dashboard (requires `admin` role verified server-side).
- `[Planned]` FR-ADM-02: View, search, and manage renter and owner accounts (e.g., suspend/activate, view role/status).
- `[Planned]` FR-ADM-03: Moderate rental listings (inspect, approve/hide, or remove fake/inappropriate listings).
- `[Planned]` FR-ADM-04: Review and resolve reported listings and reported users with moderation notes.

## 6. Non-Functional Requirements

- **Performance:** Fast initial load with Vite bundling, responsive pagination, indexed MongoDB queries, and optimized Cloudinary image URLs.
- **Usability & Accessibility:** Mobile-first responsive layouts, semantic HTML, keyboard navigation, clear focus states, empty/loading/error states, and WCAG-friendly contrast.
- **Security:** Firebase ID token verification on every protected route, strict server-side role and ownership checks, input validation on client and server, Helmet, CORS allowlist, rate limiting, and upload type/size restrictions.
- **Maintainability:** Modular separation of concerns (`client/` and `server/`), reusable React components, centralized Express error handling, environment-based configuration, and synchronized documentation.
- **Reliability:** Graceful error handling for network, database, Firebase, Cloudinary, and Socket.IO failures.

## 7. Business Rules (Mandatory)

1. Browsing is available without authentication.
2. Protected actions require authentication.
3. Owners can modify or delete **only their own** listings.
4. Firebase handles authentication exclusively; no separate competing auth system is allowed.
5. Express verifies Firebase ID tokens via Firebase Admin SDK.
6. MongoDB stores user profiles and roles (never self-escalated to `admin`).
7. No online payment functionality in MVP.
8. No automatic booking or confirmation system in MVP.
9. Enquiries do **not** automatically change room availability.
10. Owners manually update listing availability.
11. Admin-only endpoints and views must be strictly protected by verified role checks.

## 8. MVP Scope

Included in MVP (Phases 1–7):
- Responsive public storefront (homepage, browse/search/filter/sort, listing detail page).
- Firebase Auth + MongoDB profile sync + role-based routing/authorization (`renter`, `owner`, `admin`).
- Owner CRUD for listings with multi-image Cloudinary uploads and HTML5 Geolocation opt-in capture.
- Renter favourites, phone contact, enquiries, and Socket.IO real-time messaging.
- Admin dashboard for users, listing moderation, and reports.
- Automated/manual testing, security hardening, documentation, and deployment (Vercel + Render).

## 9. Out of Scope & Future Features

Explicitly excluded from the initial MVP:
- Online rent/deposit payments, payment gateways, or escrow.
- Automatic booking confirmation, lease/rental agreements, or digital signatures.
- Automated availability updates driven by enquiries.
- Native mobile apps (iOS/Android).
- AI recommendation engines, virtual 3D tours, or automated KYC/background verification.
- SMS/OTP billing workflows beyond what Firebase may support later.

## 10. High-Level Acceptance Criteria

- Public users can browse, search, filter, sort, and inspect listing details without signing in.
- Users can register/log in via Firebase, and backend endpoints reject missing/invalid/expired ID tokens with `401`.
- Non-owners attempting to edit/delete another owner's listing receive `403`.
- Non-admin users attempting to access admin APIs or dashboards receive `403` and cannot view admin data.
- Submitting an enquiry creates a persisted enquiry record without altering the listing's `availabilityStatus`.
- Real-time chat messages persist in MongoDB and deliver live via Socket.IO to authorized conversation participants only.
- No payment or booking flows exist anywhere in the codebase or UI.
- Documentation stays synchronized with the actual implementation state.
