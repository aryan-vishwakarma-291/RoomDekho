# RoomDekho — System Design

**Status:** Planned Design (No application code implemented yet)  
**Last Updated:** 2026-12-19

---

## 1. Core Actors & Workflows

### 1.1 Public / Guest Workflow
1. Visitor lands on the Homepage (`/`).
2. Searches by city/locality or clicks a property category (`room`, `pg`, `flat`, `apartment`).
3. Redirects to Browse Listings (`/listings`) with URL query parameters preserving filters/sort.
4. Applies rent range, category, facilities, and sort filters; paginates results.
5. Opens Listing Details (`/listings/:id`) to view gallery, rent/deposit, facilities, description, availability, and owner summary.
6. Attempting a protected action (Save Favourite, Send Enquiry, Chat, Report) redirects to `/login` with return path preserved.

### 1.2 Renter Workflow
1. Registers or logs in via Firebase Authentication and completes profile onboarding (`role: "renter"`).
2. Browses and saves favourite listings (`/favorites`).
3. Contacts owner via `tel:` link (when owner phone is available and renter is authenticated).
4. Submits an enquiry for a listing (creates an `Enquiry` document; listing availability **does not change**).
5. Opens a conversation thread with the owner (`/messages/:conversationId`) and exchanges real-time messages via Socket.IO.
6. Tracks sent enquiries (`/dashboard/enquiries`) and updates own profile (`/profile`).
7. Can submit a report against suspicious listings or users (`/reports` action modal).

### 1.3 Property Owner Workflow
1. Registers or logs in via Firebase Authentication and selects `role: "owner"` during onboarding.
2. Views Owner Dashboard (`/owner/dashboard`) showing listing counts, availability breakdown, and recent enquiries.
3. Creates a listing (`/owner/listings/new`): fills details, optionally captures browser coordinates via HTML5 Geolocation API, selects multiple images, validates inputs, and submits (`POST /api/listings`).
4. Backend uploads images to Cloudinary and stores listing in MongoDB linked to `ownerId`.
5. Edits or deletes **only own listings**; server enforces `listing.ownerId === req.user._id`.
6. Manually changes `availabilityStatus` (`available` / `occupied` / `paused`).
7. Reviews incoming enquiries (`/owner/enquiries`), updates enquiry status (`pending` → `replied` / `closed`), and chats with renters via Socket.IO.

### 1.4 Admin Workflow
1. Logs in via Firebase Authentication with an account whose MongoDB role is pre-set to `admin`.
2. Accesses Admin Dashboard (`/admin`) with overview metrics (users, listings, open reports).
3. Moderates listings: inspects flagged/active listings, toggles moderation visibility (`active`, `hidden`, `removed`).
4. Manages users/owners: views accounts, suspends/reactivates abusive accounts (suspended accounts are blocked by backend middleware).
5. Reviews reported listings and users, adds moderation notes, and marks reports `resolved` or `dismissed`.

## 2. System Interaction Diagrams

### 2.1 Enquiry & Real-Time Chat Flow

```mermaid
sequenceDiagram
    participant R as Renter Client
    participant S as Express + Socket.IO Server
    participant M as MongoDB Atlas
    participant O as Owner Client

    R->>S: POST /api/enquiries (listingId, message)
    S->>M: Verify listing exists & is active
    S->>M: Create Enquiry (availabilityStatus unchanged)
    S->>M: Find or create Conversation (listingId, renterId, ownerId)
    S-->>R: 201 Created (enquiry + conversationId)
    S-->>O: Socket event "enquiry:new" (if online)

    R->>S: Socket connect (auth: Firebase ID Token)
    S->>S: Verify token + attach user
    R->>S: emit "conversation:join" (conversationId)
    S->>M: Verify user is renterId or ownerId
    R->>S: emit "message:send" (conversationId, text)
    S->>M: Persist Message + update Conversation.lastMessageAt
    S-->>R: emit "message:new"
    S-->>O: emit "message:new"
```

### 2.2 Listing Creation with Image Upload Flow

```mermaid
flowchart TD
    A["Owner submits Create Listing form"] --> B["Client-side validation\n(required fields, file count/type/size)"]
    B --> C["POST /api/listings\nmultipart/form-data + Bearer ID Token"]
    C --> D["Auth Middleware\nverify Firebase ID token & load User"]
    D --> E["Role Middleware\nrequire owner (or admin)"]
    E --> F["Multer Memory Storage\nvalidate MIME & size limits"]
    F --> G["Schema Validation\n(rent, deposit, category, text fields)"]
    G --> H["Upload images to Cloudinary"]
    H --> I["Save Listing doc in MongoDB\n(with Cloudinary URLs & public_ids)"]
    I --> J{"Save succeeded?"}
    J -->|Yes| K["Return 201 Created"]
    J -->|No| L["Clean up uploaded Cloudinary assets & return error"]
```

## 3. Component & Module Responsibilities

### Backend Layers
- **Routes (`server/src/routes/`):** Map HTTP paths and attach middleware stacks (`authenticate`, `requireRole`, `validate`, `upload`).
- **Controllers (`server/src/controllers/`):** Parse validated request data, call services/models, return formatted HTTP responses.
- **Services (`server/src/services/`):** Reusable business operations (Cloudinary upload/delete, conversation creation, report resolution).
- **Models (`server/src/models/`):** Mongoose schemas, validation rules, indexes, and helper statics.
- **Socket (`server/src/socket/`):** Handshake authentication, room authorization, message persistence, typing/read events (optional MVP polish), and error emission.

### Frontend Layers
- **Layouts:** `PublicLayout` (navbar + footer), `DashboardLayout` (sidebar/tabs for renter/owner), `AdminLayout` (moderation sidebar).
- **Route Guards:** `ProtectedRoute` (requires auth), `RoleRoute` (requires `owner` or `admin`).
- **Contexts/State:** `AuthContext` (Firebase auth observer + synced Mongo profile), `SocketContext` (authenticated socket instance lifecycle).
- **API Layer:** Shared Axios/Fetch wrapper attaching fresh Firebase ID token (`getIdToken()`) and normalizing API errors.

## 4. Data Flow Principles

- **URL-driven discovery:** Browse filters, search text, sort, and pagination live in URL query params so pages are shareable and reload-safe.
- **Server-authoritative state:** Roles, ownership, availability, moderation status, and account suspension are always checked on the backend.
- **Manual availability invariant:** Creating, replying to, or closing an enquiry **never** mutates `Listing.availabilityStatus`.
- **Single source of truth for media:** Database stores both `url` and `publicId` so Cloudinary assets can be deleted cleanly when removed or replaced.
- **Consistent pagination:** List endpoints accept `page` and `limit` with capped `limit` values and return `{ items, pagination }`.
