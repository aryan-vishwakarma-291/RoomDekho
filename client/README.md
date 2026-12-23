# RoomDekho — Client (`client/`)

React + Vite + Tailwind CSS frontend for **RoomDekho** (enquiry-based room and rental accommodation marketplace).

## Current Status
- **Phase 1:** Responsive public storefront (`HomePage`, `ListingsPage`, `NotFoundPage`) using temporary sample placeholder data (`src/data/sampleListings.js`).
- **Phase 2:** Firebase Authentication (`firebase`), `AuthProvider`, `ProtectedRoute`, `RoleRoute`, `/login`, `/register`, `/onboarding`, `/profile`, and backend integration with `/api/users/sync` and `/api/users/me` (GET/PATCH). Live auth requires creating `client/.env` from `.env.example`.
- No listing CRUD, Cloudinary uploads, enquiries, or messaging implemented yet (Phases 3–5).

## Environment Setup
```bash
cp .env.example .env
# Fill in VITE_API_BASE_URL and VITE_FIREBASE_* values (never commit .env).
```

## Scripts
```bash
npm run dev      # Start Vite dev server
npm run lint     # Run oxlint checks
npm run build    # Production build into dist/
npm run preview  # Preview production build locally
```

See the root [`README.md`](../README.md) and [`docs/PROJECT_MEMORY.md`](../docs/PROJECT_MEMORY.md) for full project documentation.
