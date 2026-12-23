# RoomDekho — API Documentation

**Base URL (Planned):** `/api` (Local dev default: `http://localhost:5000/api`)  
**Status:** Partial Implementation (`/api/health` & `/api/users/*` Implemented; Domain Routes Planned)  
**Last Updated:** 2026-12-23

---

## 1. Conventions

### Authentication Header
Protected endpoints require a valid Firebase ID token:
```http
Authorization: Bearer <firebase-id-token>
```

### Standard Response Envelopes

Success:
```json
{
  "success": true,
  "message": "Optional human-readable message",
  "data": {}
}
```

Error:
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human-readable error description",
    "details": []
  }
}
```

### Common HTTP Status Codes
- `200 OK` / `201 Created`
- `400 Bad Request` — Invalid query/body or upload constraint failure
- `401 Unauthorized` — Missing, invalid, or expired Firebase ID token
- `403 Forbidden` — Insufficient role, suspended account, or non-owner access
- `404 Not Found` — Resource does not exist
- `409 Conflict` — Duplicate record (e.g., already favourited, duplicate report where restricted)
- `429 Too Many Requests` — Rate limit exceeded
- `500 Internal Server Error` — Unhandled server failure

---

## 2. Health Check

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | **[Implemented & Tested]** Server & DB readiness probe (`status`, `environment`, `database`, `timestamp`) |

## 3. Auth & Users (`/api/users`)

| Method | Endpoint | Auth / Role | Description |
| --- | --- | --- | --- |
| `POST` | `/api/users/sync` | Firebase Token | **[Implemented & Unit-Tested]** Creates initial MongoDB profile (`renter`/`owner` only; rejects `admin`/status tampering; never overwrites role on repeat sync; `403` if suspended). |
| `GET` | `/api/users/me` | Authenticated | **[Implemented & Unit-Tested]** Fetch current authenticated user's MongoDB profile & role (`404` if missing, `403` if suspended). |
| `PATCH` | `/api/users/me` | Authenticated | **[Implemented & Unit-Tested]** Update own `fullName`, `phone`, `city`, `avatarUrl`. Strictly rejects `role`, `status`, `firebaseUid`, `email`, or unknown fields (`400`). |

## 4. Listings (`/api/listings`)

| Method | Endpoint | Auth / Role | Description |
| --- | --- | --- | --- |
| `GET` | `/api/listings` | Public | Browse active listings. Query params: `q`, `city`, `locality`, `category`, `minRent`, `maxRent`, `facilities` (comma-separated), `availability` (`available`/`occupied`), `sort` (`newest`, `price_asc`, `price_desc`), `page`, `limit`. |
| `GET` | `/api/listings/:id` | Public | View single active listing detail (owner phone returned only when authenticated). |
| `GET` | `/api/listings/mine` | `owner` | List all listings owned by the authenticated owner (includes `paused` / `occupied` / `hidden` statuses). |
| `POST` | `/api/listings` | `owner` | Create listing (`multipart/form-data` with images uploaded to Cloudinary). |
| `PATCH` | `/api/listings/:id` | `owner` (own) | Update listing fields and/or add/remove photos (strict ownership check). |
| `PATCH` | `/api/listings/:id/availability` | `owner` (own) | Manually update `availabilityStatus` (`available`, `occupied`, `paused`). |
| `DELETE` | `/api/listings/:id` | `owner` (own) / `admin` | Delete listing and clean up Cloudinary images. |

## 5. Favourites (`/api/favorites`)

| Method | Endpoint | Auth / Role | Description |
| --- | --- | --- | --- |
| `GET` | `/api/favorites` | Authenticated | Get logged-in user's saved listings (paginated). |
| `POST` | `/api/favorites/:listingId` | Authenticated | Save listing to favourites (idempotent or `409`). |
| `DELETE` | `/api/favorites/:listingId` | Authenticated | Remove listing from favourites. |

## 6. Enquiries (`/api/enquiries`)

| Method | Endpoint | Auth / Role | Description |
| --- | --- | --- | --- |
| `POST` | `/api/enquiries` | Authenticated | Send enquiry for a listing (`listingId`, `message`, optional `preferredMoveIn`). Does **not** alter `availabilityStatus`. Also ensures a `Conversation` exists. |
| `GET` | `/api/enquiries/sent` | Authenticated | List enquiries sent by current renter. |
| `GET` | `/api/enquiries/received` | `owner` | List enquiries received for owner's listings (filter by `status`). |
| `PATCH` | `/api/enquiries/:id/status` | `owner` (own) | Update enquiry status (`replied`, `closed`) and optional `ownerResponse`. |

## 7. Messaging (`/api/conversations`)

| Method | Endpoint | Auth / Role | Description |
| --- | --- | --- | --- |
| `GET` | `/api/conversations` | Authenticated | List user's conversations sorted by `lastMessageAt`. |
| `POST` | `/api/conversations` | Authenticated | Find or create a conversation for a `listingId` between renter and listing owner. |
| `GET` | `/api/conversations/:id/messages` | Participant only | Fetch paginated message history for a conversation. |
| `POST` | `/api/conversations/:id/messages` | Participant only | Fallback REST message creation (also emits via Socket.IO). |

### Planned Socket.IO Events
- Handshake auth: `socket.handshake.auth.token` (Firebase ID Token verified by Firebase Admin SDK).
- Client → Server: `conversation:join`, `conversation:leave`, `message:send`, `conversation:read`.
- Server → Client: `message:new`, `enquiry:new`, `conversation:updated`, `error:event`.

## 8. Reports (`/api/reports`)

| Method | Endpoint | Auth / Role | Description |
| --- | --- | --- | --- |
| `POST` | `/api/reports` | Authenticated | Report a listing or user (`targetType`, `targetId`, `reason`, `details`). |

## 9. Admin (`/api/admin`)

All `/api/admin/*` routes strictly require `authenticate` + `requireRole("admin")`.

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/admin/stats` | Summary metrics (users, owners, active/hidden listings, open reports). |
| `GET` | `/api/admin/users` | Paginated user/owner directory with search and `role`/`status` filters. |
| `PATCH` | `/api/admin/users/:id/status` | Suspend or reactivate a user account (`active` / `suspended`). |
| `GET` | `/api/admin/listings` | List all listings (including hidden/removed) for moderation. |
| `PATCH` | `/api/admin/listings/:id/moderation` | Set `moderationStatus` (`active`, `hidden`, `removed`) + `moderationNote`. |
| `DELETE` | `/api/admin/listings/:id` | Permanently delete a fake/inappropriate listing and its images. |
| `GET` | `/api/admin/reports` | List reports filtered by `status` and `targetType`. |
| `PATCH` | `/api/admin/reports/:id` | Update report `status` (`reviewed`, `resolved`, `dismissed`) + `adminNote`. |
