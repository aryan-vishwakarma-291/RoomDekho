# RoomDekho — Database Schema

**Database:** MongoDB Atlas (Mongoose ODM)  
**Status:** All Core MVP Models Implemented (`User`, `Listing`, `Favorite`, `Enquiry`, `Message`, `Report` in `server/src/models/`; `conversations` superseded by **D-011**)  
**Last Updated:** 2026-12-25

---

## 1. Collections Overview

| Collection | Model Name | Purpose |
| --- | --- | --- |
| `users` | `User` | Application profiles, roles, account status linked to Firebase UID |
| `listings` | `Listing` | Rental properties published by owners |
| `favorites` | `Favorite` | Renter saved/bookmarked listings |
| `enquiries` | `Enquiry` | Renter enquiries sent to owners (never alters availability) |
| `conversations` | `Conversation` | 1-to-1 chat threads between a renter and owner about a listing |
| `messages` | `Message` | Individual real-time chat messages inside a conversation |
| `reports` | `Report` | Moderation reports targeting listings or users |

All collections use Mongoose `{ timestamps: true }` (`createdAt`, `updatedAt`).

## 2. Collection Definitions

### 2.1 `users` (`User`)

| Field | Type | Required | Constraints / Notes |
| --- | --- | --- | --- |
| `_id` | `ObjectId` | Auto | Primary key |
| `firebaseUid` | `String` | Yes | Unique, indexed; links strictly to Firebase Auth UID |
| `email` | `String` | Yes | Lowercase, trimmed, unique |
| `fullName` | `String` | Yes | Trimmed, 2–80 chars |
| `phone` | `String` | No | Validated phone format (required when publishing as owner / calling preference) |
| `role` | `String` | Yes | Enum: `renter`, `owner`, `admin` (default `renter`; `admin` never self-assignable via API) |
| `city` | `String` | No | Optional user city |
| `avatarUrl` | `String` | No | Cloudinary or Firebase photo URL |
| `status` | `String` | Yes | Enum: `active`, `suspended` (default `active`) |
| `createdAt` / `updatedAt` | `Date` | Auto | Timestamps |

Indexes: `{ firebaseUid: 1 }` (unique), `{ email: 1 }` (unique), `{ role: 1, status: 1 }`.

### 2.2 `listings` (`Listing`)

| Field | Type | Required | Constraints / Notes |
| --- | --- | --- | --- |
| `_id` | `ObjectId` | Auto | Primary key |
| `ownerId` | `ObjectId` | Yes | Ref `User`, indexed |
| `title` | `String` | Yes | Trimmed, 5–120 chars |
| `description` | `String` | Yes | Trimmed, 20–3000 chars |
| `category` | `String` | Yes | Enum: `room`, `pg`, `flat`, `apartment` |
| `rent` | `Number` | Yes | Monthly rent in INR (`>= 0`) |
| `deposit` | `Number` | Yes | Security deposit in INR (`>= 0`) |
| `location.city` | `String` | Yes | Trimmed, indexed |
| `location.locality` | `String` | Yes | Trimmed, indexed |
| `location.address` | `String` | No | Full/partial address string (displayed responsibly) |
| `location.coordinates` | `GeoJSON Point` | No | `{ type: "Point", coordinates: [lng, lat] }` via HTML5 Geolocation API |
| `facilities` | `[String]` | No | Normalized facility slugs (e.g., `wifi`, `ac`, `parking`, `food`, `laundry`, `attached_bath`, `power_backup`, `furnished`, `cctv`, `water_purifier`) |
| `images` | `[Object]` | Yes (min 1 on publish) | `[{ url: String, publicId: String }]` stored in Cloudinary |
| `availabilityStatus` | `String` | Yes | Enum: `available`, `occupied`, `paused` (default `available`; **owner-controlled manually**) |
| `moderationStatus` | `String` | Yes | Enum: `active`, `hidden`, `removed` (default `active`; admin-controlled) |
| `moderationNote` | `String` | No | Optional admin moderation note |
| `createdAt` / `updatedAt` | `Date` | Auto | Timestamps |

Indexes:
- `{ ownerId: 1, createdAt: -1 }`
- `{ moderationStatus: 1, availabilityStatus: 1, "location.city": 1, category: 1, rent: 1 }`
- `{ createdAt: -1 }`
- Text index on `{ title: "text", description: "text", "location.city": "text", "location.locality": "text" }`
- `2dsphere` sparse index on `{ "location.coordinates": "2dsphere" }`

### 2.3 `favorites` (`Favorite`)

| Field | Type | Required | Constraints / Notes |
| --- | --- | --- | --- |
| `_id` | `ObjectId` | Auto | Primary key |
| `userId` | `ObjectId` | Yes | Ref `User` |
| `listingId` | `ObjectId` | Yes | Ref `Listing` |
| `createdAt` | `Date` | Auto | Timestamp |

Indexes: `{ userId: 1, listingId: 1 }` (unique compound), `{ userId: 1, createdAt: -1 }`.

### 2.4 `enquiries` (`Enquiry`)

| Field | Type | Required | Constraints / Notes |
| --- | --- | --- | --- |
| `_id` | `ObjectId` | Auto | Primary key |
| `listingId` | `ObjectId` | Yes | Ref `Listing` |
| `renterId` | `ObjectId` | Yes | Ref `User` |
| `ownerId` | `ObjectId` | Yes | Ref `User` (denormalized from listing for fast owner queries) |
| `message` | `String` | Yes | Trimmed, 10–1000 chars |
| `preferredMoveIn` | `Date` | No | Optional move-in date note |
| `status` | `String` | Yes | Enum: `pending`, `responded`, `closed` (default `pending`) |
| `ownerResponse` | `String` | No | Optional owner reply note (max 1000 chars) |
| `createdAt` / `updatedAt` | `Date` | Auto | Timestamps |

> **Business Rule:** Creating, updating, or closing an `Enquiry` **never** changes `Listing.availabilityStatus`.

Indexes: `{ listingId: 1, renterId: 1 }` (partial unique where `status` in `["pending", "responded"]`), `{ ownerId: 1, status: 1, createdAt: -1 }`, `{ renterId: 1, createdAt: -1 }`, `{ listingId: 1 }`.

### 2.5 `conversations` *(Superseded by D-011)*
Each `Enquiry` document serves directly as the conversation/thread (`enquiryId`) between its `renterId` and `ownerId`. No separate `conversations` collection is created.

### 2.6 `messages` (`Message`)

| Field | Type | Required | Constraints / Notes |
| --- | --- | --- | --- |
| `_id` | `ObjectId` | Auto | Primary key |
| `enquiryId` | `ObjectId` | Yes | Ref `Enquiry`, indexed (conversation thread) |
| `senderId` | `ObjectId` | Yes | Ref `User` (server-derived only) |
| `recipientId` | `ObjectId` | Yes | Ref `User` (server-derived counterpart) |
| `body` | `String` | Yes | Trimmed, 1–2000 chars |
| `clientMessageId` | `String` | No | Optional client idempotency key (max 80 chars) to prevent duplicates |
| `readAt` | `Date` | No | `null` until recipient opens/marks thread read |
| `createdAt` / `updatedAt` | `Date` | Auto | Timestamps |

Indexes: `{ enquiryId: 1, createdAt: 1 }`, `{ recipientId: 1, readAt: 1, enquiryId: 1 }`, `{ enquiryId: 1, senderId: 1, clientMessageId: 1 }` (unique partial where `clientMessageId` is non-empty string).

### 2.7 `reports` (`Report`)

| Field | Type | Required | Constraints / Notes |
| --- | --- | --- | --- |
| `_id` | `ObjectId` | Auto | Primary key |
| `reporterId` | `ObjectId` | Yes | Ref `User` |
| `targetType` | `String` | Yes | Enum: `listing`, `user` |
| `targetId` | `ObjectId` | Yes | Ref `Listing` or `User` (resolved by `targetType`) |
| `reason` | `String` | Yes | Enum: `fake_listing`, `scam_fraud`, `inappropriate_content`, `wrong_info`, `harassment`, `other` |
| `details` | `String` | No | Max 1000 chars |
| `status` | `String` | Yes | Enum: `open`, `reviewed`, `resolved`, `dismissed` (default `open`) |
| `adminNote` | `String` | No | Admin resolution note |
| `resolvedBy` | `ObjectId` | No | Ref `User` (`admin`) |
| `createdAt` / `updatedAt` | `Date` | Auto | Timestamps |

Indexes: `{ status: 1, createdAt: -1 }`, `{ targetType: 1, targetId: 1 }`, `{ reporterId: 1 }`, `{ reporterId: 1, targetType: 1, targetId: 1 }` (unique partial where `status: "open"`).

## 3. Relationships Diagram

```mermaid
erDiagram
    USER ||--o{ LISTING : "owns (ownerId)"
    USER ||--o{ FAVORITE : "saves"
    LISTING ||--o{ FAVORITE : "saved in"
    USER ||--o{ ENQUIRY : "sends (renterId)"
    USER ||--o{ ENQUIRY : "receives (ownerId)"
    LISTING ||--o{ ENQUIRY : "receives"
    LISTING ||--o{ CONVERSATION : "topic of"
    USER ||--o{ CONVERSATION : "participates"
    CONVERSATION ||--o{ MESSAGE : "contains"
    USER ||--o{ REPORT : "submits"
```

## 4. Ownership & Access Rules

- **Public reads:** Only `listings` where `moderationStatus === "active"` (owner phone exposed only to authenticated users or according to finalized privacy setting).
- **Profile updates:** Users can update only their own non-privileged fields (`fullName`, `phone`, `city`, `avatarUrl`). Never `role` or `status` directly after onboarding.
- **Listing writes:** Only `owner` matching `listing.ownerId` can update, delete, or change `availabilityStatus`. `admin` may moderate `moderationStatus` or delete fake/inappropriate listings.
- **Enquiries:** Visible only to `renterId`, `ownerId`, or `admin`.
- **Conversations & Messages:** Accessible strictly to `conversation.renterId` or `conversation.ownerId`.
- **Reports:** Any authenticated user can create a report; only `admin` can list/resolve/dismiss reports.
