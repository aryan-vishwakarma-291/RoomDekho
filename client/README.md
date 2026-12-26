# RoomDekho — Client (`client/`)

React 19 + Vite 8 + Tailwind CSS v4 frontend for **RoomDekho** (enquiry-based room and rental accommodation marketplace).

## Implemented Features
- **Public Discovery:** Homepage (`/`), live MongoDB-backed listings page (`/listings`) with URL-synced search/filters/sorting/pagination, standalone detail page (`/listings/:id`) with image gallery & lightbox, and 404 page (`*`).
- **Authentication & Profile:** Firebase Auth (`AuthProvider`), `ProtectedRoute`, `RoleRoute`, `/login`, `/register`, `/onboarding`, and `/profile`.
- **Renter Workflows:** Persistent favourites (`/favorites` + heart toggle), enquiry submission & tracking (`/enquiries`), real-time Socket.IO messaging (`/messages`, `/messages/:enquiryId`, unread badge in navbar), and listing reporting (`ReportDialog`).
- **Owner Workflows:** Protected Owner Dashboard (`/owner/dashboard`), create/edit/delete listings (`/owner/listings/new`, `/owner/listings/:id/edit`), multi-image Cloudinary picker/gallery, manual availability toggles, incoming enquiry management, and real-time renter chat.
- **Admin Console:** Strictly role-gated `/admin` dashboard with live platform KPIs and Users, Listings, and Reports moderation tabs.

## Environment Setup
```bash
cp .env.example .env
# Fill in VITE_API_BASE_URL, VITE_SOCKET_URL, and VITE_FIREBASE_* values.
# Never put server secrets in VITE_* variables and never commit .env.
```

In production builds (`import.meta.env.PROD`), `VITE_API_BASE_URL` and `VITE_SOCKET_URL` are required — the app fails clearly instead of falling back to `localhost`. SPA routing on Vercel is configured in [`vercel.json`](./vercel.json).

## Scripts
```bash
npm run dev      # Start Vite dev server (http://localhost:5173)
npm run lint     # Run oxlint (0 warnings, 0 errors across 61 files)
npm run build    # Production build into dist/
npm run preview  # Preview production build locally
```

See the root [`README.md`](../README.md) and [`docs/DEPLOYMENT.md`](../docs/DEPLOYMENT.md) for full architecture and deployment instructions.
