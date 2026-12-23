# RoomDekho — Project Architecture

**Status:** Planned Architecture (No application code implemented yet)  
**Last Updated:** 2026-12-19

---

## 1. Technology Stack

| Layer | Technology | Purpose |
| --- | --- | --- |
| Frontend | React.js + Vite | SPA client, fast HMR, production bundling |
| Styling | Tailwind CSS | Utility-first responsive UI styling & design tokens |
| Backend | Node.js + Express.js | REST API, validation, authorization, business logic |
| Database | MongoDB Atlas + Mongoose | Primary data store for profiles, roles, listings, enquiries, chat, reports |
| Authentication | Firebase Authentication + Firebase Admin SDK | Client identity/session + server-side ID token verification |
| Image Storage | Cloudinary | Multi-image upload, storage, and transformation CDN |
| Real-Time Messaging | Socket.IO | Authenticated real-time renter–owner chat |
| Location | HTML5 Geolocation API | Optional browser-side coordinate capture for listings/nearby hints |
| Deployment | Vercel (Frontend) + Render (Backend) | Managed cloud hosting |
| Version Control | Git + GitHub | Source control and collaboration |

## 2. High-Level Architecture

```mermaid
flowchart LR
    User["Browser (Renter / Owner / Admin)"]
    Vercel["Vercel\nReact + Vite + Tailwind"]
    Firebase["Firebase Auth\n(ID Tokens)"]
    Render["Render\nNode.js + Express + Socket.IO"]
    AdminSDK["Firebase Admin SDK\n(Token Verification)"]
    Mongo["MongoDB Atlas\n(Mongoose)"]
    Cloudinary["Cloudinary\n(Listing Images)"]

    User -->|"HTTPS"| Vercel
    User -->|"Sign Up / Login"| Firebase
    Vercel -->|"REST API + Bearer ID Token"| Render
    Vercel <-->|"Socket.IO + ID Token"| Render
    Render -->|"Verify ID Token"| AdminSDK
    AdminSDK -.-> Firebase
    Render <-->|"Mongoose ODM"| Mongo
    Render -->|"Signed/Server Image Upload"| Cloudinary
    User -->|"Optimized Image URLs"| Cloudinary
```

## 3. Proposed Repository Structure

```text
RoomDekho/
├── client/                  # React + Vite + Tailwind CSS (Planned - Phase 1)
│   ├── public/
│   └── src/
│       ├── assets/
│       ├── components/      # Reusable UI & domain components
│       ├── context/         # Auth / Socket / Toast contexts
│       ├── hooks/           # Custom React hooks
│       ├── layouts/         # Public, Dashboard, Admin layouts
│       ├── pages/           # Route-level pages
│       ├── services/        # Axios/API client, Firebase client config
│       ├── utils/           # Formatting, validation helpers, constants
│       ├── App.jsx
│       └── main.jsx
├── server/                  # Node.js + Express + Socket.IO (Planned - Phase 3)
│   └── src/
│       ├── config/          # env, db, firebaseAdmin, cloudinary, cors
│       ├── controllers/     # Route handlers
│       ├── middleware/      # auth, role, ownership, validate, error, rateLimit
│       ├── models/          # Mongoose schemas
│       ├── routes/          # Express routers
│       ├── services/        # Business logic & external integrations
│       ├── socket/          # Socket.IO auth & chat event handlers
│       ├── utils/           # ApiError, asyncHandler, logger helpers
│       └── server.js        # HTTP + Socket.IO entrypoint
├── docs/                    # Living project documentation
│   └── reference/           # Original reference documents (.docx, .pdf)
├── README.md
└── AGENTS.md
```

> **Repository Root Note (Normalized 2026-12-19):** `c:\Users\Lenovo\Desktop\RoomDekho` is the permanent Git repository root. `client/` and `server/` will sit directly under this root, matching Vercel (`client`) and Render (`server`) root directory settings.

## 4. Frontend & Backend Responsibilities

### Frontend (`client/`)
- Public marketing homepage, navigation, responsive property browsing, search/filter/sort UI.
- Firebase client SDK login/registration and automatic retrieval of fresh ID tokens.
- Protected routes tailored to `renter`, `owner`, and `admin` UX (with backend remaining the authoritative enforcer).
- Client-side form validation, image selection previews, HTML5 Geolocation opt-in capture.
- Real-time chat client via `socket.io-client`.
- Friendly loading, empty, and error states.

### Backend (`server/`)
- Verifies Firebase ID tokens via Firebase Admin SDK on every protected REST endpoint and Socket.IO connection.
- Loads authoritative user profile, role, and account status (`active`/`suspended`) from MongoDB.
- Enforces RBAC (`renter`, `owner`, `admin`) and resource ownership checks (owners edit only their own listings; users access only their own enquiries/conversations).
- Validates all request bodies, query params, and file uploads.
- Manages Cloudinary upload/deletion lifecycle for listing photos.
- Persists chat messages and broadcasts events to authorized room participants via Socket.IO.
- Exposes consistent JSON envelopes and centralized error handling.

## 5. Authentication & Authorization Architecture

```mermaid
sequenceDiagram
    participant C as React Client
    participant F as Firebase Auth
    participant S as Express API
    participant A as Firebase Admin SDK
    participant M as MongoDB

    C->>F: Sign up / Sign in
    F-->>C: Firebase User + ID Token
    C->>S: Request + Authorization: Bearer <ID Token>
    S->>A: verifyIdToken(token)
    A-->>S: Decoded token (uid, email, email_verified)
    S->>M: Find User by firebaseUid
    M-->>S: User doc (role, status)
    S->>S: Check role & ownership + status != suspended
    S-->>C: Authorized JSON response (or 401/403)
```

Key rules:
- Firebase is the **sole** identity provider.
- MongoDB is the **sole** source of truth for application roles and profile fields.
- Clients cannot assign or elevate themselves to `admin`.
- No custom password hashing or competing JWT login flow is implemented.

## 6. External Service Integrations

1. **Firebase Authentication (Client) & Firebase Admin SDK (Server):** Identity lifecycle and token verification.
2. **MongoDB Atlas:** Cloud-hosted replica set accessed via Mongoose connection string.
3. **Cloudinary:** Listing photograph storage, format optimization, and responsive CDN delivery. Images will be uploaded through the backend using `multer` (memory storage with strict size/MIME limits) → Cloudinary SDK stream upload (or signed preset if later decided in `DECISIONS.md`).
4. **HTML5 Geolocation API:** Browser-native opt-in coordinate lookup (`navigator.geolocation`) used to capture optional latitude/longitude for owner listings (and optional "near me" enhancements later).

## 7. Deployment Architecture

- **Frontend (`client/`):** Deployed to **Vercel** as a static Vite build (`dist/`) with SPA fallback rewrites and `VITE_*` environment variables.
- **Backend (`server/`):** Deployed to **Render** as a persistent Node.js Web Service (supports both Express REST and long-lived Socket.IO WebSocket connections).
- **Database:** **MongoDB Atlas** with restricted network access and least-privilege database user.
- **CORS:** Render backend allowlists the Vercel production origin (and local dev origin in development).
- **Health Check:** `GET /api/health` endpoint for Render readiness checks.

*(Exact deployment configuration and troubleshooting are documented in [DEPLOYMENT.md](./DEPLOYMENT.md).)*
