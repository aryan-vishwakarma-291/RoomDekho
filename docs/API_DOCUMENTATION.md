# RoomDekho — API Documentation

**Base URL (Planned):** `/api` (Local dev default: `http://localhost:5000/api`)  
**Status:** All MVP Backend APIs Implemented & Unit-Tested (Frontend Integrated Incl. `/admin` Dashboard UI)  
**Last Updated:** 2026-12-25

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
| `GET` | `/api/listings` | Public | **[Implemented & Unit-Tested]** Browse `moderationStatus: "active"` listings. Query params: `q`, `city`, `locality`, `category`, `minRent`, `maxRent`, `facilities` (comma-separated), `availability`, `sort` (`newest`, `price_asc`, `price_desc`), `page`, `limit` (`max 50`). |
| `GET` | `/api/listings/:id` | Public | **[Implemented & Unit-Tested]** View single active listing detail (`400` invalid ID, `404` missing/hidden/removed). Private owner email/phone omitted. |
| `GET` | `/api/listings/mine` | `owner` | **[Implemented & Unit-Tested]** List all listings owned by authenticated owner (includes `paused` / `occupied` / `hidden` statuses). |
| `POST` | `/api/listings` | `owner` | **[Implemented & Unit-Tested — JSON]** Create listing (`images: []`; upload photos via `POST /api/listings/:id/images`). Rejects `ownerId`/`moderationStatus`/`images` tampering. |
| `POST` | `/api/listings/:id/images` | `owner` (own) | **[Implemented & Unit-Tested]** Upload `1–8` images (`multipart/form-data`, field `images`; JPEG/PNG/WebP + magic-byte check, max `5 MB` each, max `8` total per listing). Uploads to Cloudinary & rolls back on DB failure. |
| `DELETE` | `/api/listings/:id/images` | `owner` (own) | **[Implemented & Unit-Tested]** Remove single image by `{ publicId }` (rejects URLs; verifies image belongs to listing before Cloudinary delete & MongoDB `$pull`). |
| `PATCH` | `/api/listings/:id` | `owner` (own) | **[Implemented & Unit-Tested — JSON]** Update whitelisted listing fields including partial `location` updates (strict ownership `403`). |
| `PATCH` | `/api/listings/:id/availability` | `owner` (own) | **[Implemented & Unit-Tested]** Manually update `availabilityStatus` (`available`, `occupied`, `paused`; strict ownership `403`). |
| `DELETE` | `/api/listings/:id` | `owner` (own) | **[Implemented & Unit-Tested]** Delete own listing (strict ownership `403`) and automatically clean up all associated Cloudinary images. |

## 5. Favourites (`/api/favorites`)

| Method | Endpoint | Auth / Role | Description |
| --- | --- | --- | --- |
| `GET` | `/api/favorites/ids` | `renter` | **[Implemented & Unit-Tested]** Return authenticated renter's saved `listingIds[]` for hydrating heart toggles. |
| `GET` | `/api/favorites` | `renter` | **[Implemented & Unit-Tested]** Get logged-in renter's saved listings (paginated; handles deleted/hidden listings safely as `isAvailable: false, listing: null`). |
| `POST` | `/api/favorites/:listingId` | `renter` | **[Implemented & Unit-Tested]** Save active listing to favourites (`400` invalid ID, `404` missing/hidden/removed, `409` duplicate / race `11000`). |
| `DELETE` | `/api/favorites/:listingId` | `renter` | **[Implemented & Unit-Tested]** Remove listing from renter's own favourites (works even when referenced listing has been deleted). |

## 6. Enquiries (`/api/enquiries`)

| Method | Endpoint | Auth / Role | Description |
| --- | --- | --- | --- |
| `POST` | `/api/enquiries` | `renter` | **[Implemented & Unit-Tested]** Send enquiry for an active listing (`listingId`, `message`, optional `preferredMoveIn`). Prevents duplicate active (`pending`/`responded`) enquiries (`409`). Never alters `availabilityStatus`. *(Conversation auto-creation arrives with Socket.IO in next Phase 5 task.)* |
| `GET` | `/api/enquiries/sent` | `renter` | **[Implemented & Unit-Tested]** List enquiries sent by current renter (`status`, `page`, `limit`). Handles deleted/hidden listings safely. |
| `GET` | `/api/enquiries/received` | `owner` | **[Implemented & Unit-Tested]** List enquiries received for owner's own listings (`status`, `page`, `limit`) plus `counts` (`total`, `pending`, `responded`, `closed`). |
| `PATCH` | `/api/enquiries/:id/status` | `owner` (own) | **[Implemented & Unit-Tested]** Update enquiry status (`pending` → `responded`/`closed`, `responded` → `responded`/`closed`; rejects `responded` → `pending` with `409 INVALID_STATUS_TRANSITION`; closed enquiries are immutable and reject edits/reopening with `409 ENQUIRY_CLOSED`; handles `11000`/race conflicts with `409`). Emits `enquiry:statusUpdated` via Socket.IO. Never alters `availabilityStatus`. |

## 7. Messaging (`/api/messages` — Enquiry-Linked Threads)

Each `Enquiry` serves as its own conversation thread (`enquiryId`). All routes require `authenticate` + `requireRole("renter", "owner")`.

| Method | Endpoint | Auth / Role | Description |
| --- | --- | --- | --- |
| `GET` | `/api/messages/unread-count` | `renter` / `owner` | **[Implemented & Unit-Tested]** Total unread message count for current user. |
| `GET` | `/api/messages/conversations` | `renter` / `owner` | **[Implemented & Unit-Tested]** List user's enquiry threads (`page`, `limit`, `status`) with `lastMessage`, per-thread `unreadCount`, `totalUnread`, and safe `counterpart`. |
| `GET` | `/api/messages/conversations/:enquiryId/messages` | Participant only | **[Implemented & Unit-Tested]** Paginated chronological message history (`page`, `limit`, `hasMore`); closed enquiries remain readable (`403` for non-participants). |
| `POST` | `/api/messages/conversations/:enquiryId/messages` | Participant only | **[Implemented & Unit-Tested]** Persist message (`body`, optional `clientMessageId` dedup) and broadcast via Socket.IO; first owner reply automatically promotes `pending` → `responded` and emits `enquiry:statusUpdated` (subsequent replies preserve `responded`); returns `enquiryStatus` and `statusChanged`; blocks closed enquiries (`403 ENQUIRY_CLOSED`). |
| `PATCH` | `/api/messages/conversations/:enquiryId/read` | Participant only | **[Implemented & Unit-Tested]** Mark incoming unread messages in the enquiry as read and emit `messages:read`. |

### Implemented Socket.IO Events
- Handshake auth: `socket.handshake.auth.token` (Firebase ID token verified by Firebase Admin SDK + MongoDB active `renter`/`owner` lookup).
- Client → Server (with ack `{ ok, data | error }`): `conversation:join`, `conversation:leave`, `message:send`, `conversation:read`.
- Server → Client: `message:new`, `conversation:updated` (includes `enquiryStatus`, `statusChanged`), `messages:read`, `enquiry:statusUpdated` (`{ enquiryId, status, previousStatus, ownerResponse, renterId, ownerId, updatedAt, source }` broadcast to `enquiry:<id>`, `user:<renterId>`, and `user:<ownerId>`).

## 8. Reports (`/api/reports`)

| Method | Endpoint | Auth / Role | Description |
| --- | --- | --- | --- |
| `POST` | `/api/reports` | Authenticated | **[Implemented & Unit-Tested]** Report an active listing or existing user (`targetType`, `targetId`, `reason`, optional `details`; required `>=10` chars when `reason === "other"`). Rate-limited (`10/15m`), blocks self-reporting (`400`) and duplicate open reports (`409`). |

## 9. Admin (`/api/admin`)

All `/api/admin/*` routes strictly require `authenticate` + `requireRole("admin")`.

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/admin/stats` | **[Implemented & Unit-Tested]** Summary metrics (`users`, `listings`, `enquiries`, `reports` breakdowns). |
| `GET` | `/api/admin/users` | **[Implemented & Unit-Tested]** Paginated user directory (`q`, `role`, `status`). Never exposes `firebaseUid`. |
| `PATCH` | `/api/admin/users/:id/status` | **[Implemented & Unit-Tested]** Suspend or reactivate a user (`active` / `suspended`). Blocks self-suspension (`400`) and suspending other admins (`403`). Disconnects live Socket.IO sessions immediately on suspension. |
| `GET` | `/api/admin/listings` | **[Implemented & Unit-Tested]** List all listings (including `hidden`/`removed`) with `q`, `moderationStatus`, `availabilityStatus`, `category`, `city`. |
| `PATCH` | `/api/admin/listings/:id/moderation` | **[Implemented & Unit-Tested]** Set `moderationStatus` (`active`, `hidden`, `removed`) + optional `moderationNote` (max `500`). |
| `DELETE` | `/api/admin/listings/:id` | **[Implemented & Unit-Tested]** Permanently delete listing and clean up associated Cloudinary images. |
| `GET` | `/api/admin/reports` | **[Implemented & Unit-Tested]** List reports (`status`, `targetType`, paginated) with safe hydrated target summaries (no `firebaseUid`/email/phone). |
| `PATCH` | `/api/admin/reports/:id` | **[Implemented & Unit-Tested]** Update report `status` (`reviewed`, `resolved`, `dismissed`) + optional `adminNote`, setting `resolvedBy`. |
