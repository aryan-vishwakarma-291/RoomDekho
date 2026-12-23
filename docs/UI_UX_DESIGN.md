# RoomDekho — UI/UX Design Guidelines

**Status:** Phase 1 Implemented (Sample Data Preview — Design System Active in `client/src/index.css`)  
**Last Updated:** 2026-12-19

---

## 1. Design Direction

RoomDekho should feel **warm, trustworthy, airy, and effortless to scan** — closer to a modern Indian housing/hospitality marketplace than a cluttered classifieds board.

Core visual principles:
- **Clarity first:** Rent, location, room category, and availability are scannable in under 2 seconds on every listing card.
- **Trust & transparency:** Clear owner badges, clean photo framing, realistic deposit/rent display, no dark patterns or fake urgency/payment buttons.
- **Mobile-first ergonomics:** Sticky search affordances, thumb-friendly tap targets (`>= 44px`), stacked forms on mobile, crisp split-view/grid layouts on desktop.
- **Honest states:** Dedicated skeleton loaders, helpful empty states, inline field validation, and actionable error banners.

## 2. Color Palette & Semantic Tokens

Defined via Tailwind CSS theme configuration in Phase 1.

| Token Role | Suggested Name | Hex | Usage |
| --- | --- | --- | --- |
| Primary Brand | `brand-600` (Teal/Emerald) | `#0F766E` | Primary CTAs, active tabs, links, brand accent |
| Primary Hover | `brand-700` | `#115E59` | Hover/pressed states |
| Primary Tint | `brand-50` | `#F0FDFA` | Selected filter chips, soft highlights |
| Secondary Accent | `amber-500` | `#F59E0B` | Featured tag / subtle warmth highlights |
| Background | `slate-50` | `#F8FAFC` | Page canvas |
| Surface | `white` | `#FFFFFF` | Cards, navbar, modals, inputs |
| Border | `slate-200` | `#E2E8F0` | Dividers, card outlines, input strokes |
| Text Primary | `slate-900` | `#0F172A` | Headings, prices, key labels |
| Text Secondary | `slate-600` | `#475569` | Locations, descriptions, metadata |
| Success / Available | `emerald-600` | `#059669` | "Available" badge, success toasts |
| Warning / Paused | `amber-600` | `#D97706` | "Paused" / "Pending" badges |
| Danger / Occupied | `rose-600` | `#E11D48` | "Occupied" / "Removed" / error states |

## 3. Typography

- **Primary Font:** `Inter` (loaded cleanly via Google Fonts or bundled font package), fallback `system-ui, -apple-system, sans-serif`.
- **Optional Display Font:** `Plus Jakarta Sans` for hero headlines and brand wordmark.
- **Scale:**
  - Hero Title: `text-3xl sm:text-5xl font-bold tracking-tight`
  - Page Heading: `text-2xl sm:text-3xl font-bold`
  - Section Heading: `text-xl font-semibold`
  - Card Title: `text-base font-semibold`
  - Price Display: `text-lg font-bold tabular-nums` (formatted in INR: `₹8,500/mo`)
  - Body Copy: `text-sm sm:text-base leading-relaxed`
  - Meta / Badges: `text-xs font-medium`

## 4. Spacing, Radius & Elevation

- **Container:** `max-w-7xl mx-auto px-4 sm:px-6 lg:px-8`.
- **Grid Rhythm:** 4px base unit; card padding `p-4`–`p-6`; section vertical spacing `py-12`–`py-20`.
- **Border Radius:** Cards `rounded-2xl`, inputs/buttons `rounded-xl`, badges/pills `rounded-full`.
- **Elevation:** Flat-modern borders (`border border-slate-200`) with subtle shadows (`shadow-sm`, `hover:shadow-md transition-shadow`).

## 5. Navigation Structure

### Top Navbar (Public & Authenticated)
- **Left:** RoomDekho brand mark + wordmark (`/`).
- **Center (Desktop):** Browse Rooms (`/listings`), Categories shortcut, How It Works (anchor).
- **Right (Guest):** "Log in" button + "Sign up" primary button (+ subtle "List your property" link).
- **Right (Authenticated):** Role-aware menu — Favourites (renter), Messages, Dashboard (Owner/Admin), User Avatar dropdown (Profile, Enquiries, Logout).
- **Mobile:** Collapsible drawer menu with clear large links.

### Dashboard Sidebars / Sub-navigation
- **Renter:** Overview/Profile, Saved Favourites, My Enquiries, Messages.
- **Owner:** Dashboard Overview, My Listings, Add Listing, Incoming Enquiries, Messages.
- **Admin:** Admin Overview, Moderate Listings, Users & Owners, Reports.

## 6. Planned Page Layouts

1. **Homepage (`/`) — Phase 1**
   - Hero section with clean search bar (City, Locality, Category, Search CTA).
   - Property Category cards (Individual Rooms, PG, Flats, Apartments).
   - Featured / Recent Listings preview grid (uses static placeholder showcase data clearly marked as sample in Phase 1 until connected to API in Phase 3/4).
   - "How RoomDekho Works" (3-step enquiry flow: Discover → Enquire/Chat → Move in off-platform).
   - Owner Callout section ("Have a spare room or PG? List it directly.").
   - Trust highlights (Direct Owner Connect, No Hidden Booking Fees, Verified Moderation).
   - Clean Footer (navigation, categories, legal/disclaimer notes).
2. **Browse Listings (`/listings`) — Phase 1 UI / Phase 4 Live Data**
   - Top search & sort bar; left filter sidebar (desktop) / filter drawer (mobile).
   - Responsive listing card grid (`1` col mobile, `2` cols tablet, `3` cols desktop).
   - Pagination controls.
3. **Listing Details (`/listings/:id`) — Phase 4**
   - Multi-photo gallery with lightbox.
   - Left column: title, category, availability badge, location, description, facilities grid, approximate map/location preview if coordinates exist.
   - Right sticky panel: Monthly rent, security deposit, owner summary card, "Call Owner", "Send Enquiry", "Chat with Owner", "Save Favourite", "Report Listing".
4. **Auth Pages (`/login`, `/register`, `/onboarding`) — Phase 2**
   - Centered card layout, clear role selector (`Looking for a room` vs `Listing a property`) during onboarding.
5. **Owner Dashboard & Listing Form (`/owner/*`) — Phase 3/5**
   - KPI summary cards, table/card view of own listings with availability toggle, multi-step or grouped listing form with drag-and-drop image previews and "Use my location" button.
6. **Messaging (`/messages`) — Phase 5**
   - Two-pane layout on desktop (conversation list + active chat pane); single-pane drill-down on mobile.
7. **Admin Dashboard (`/admin/*`) — Phase 6**
   - Summary metric cards, tabbed moderation tables with status filters and action modals.

## 7. Reusable Component Specifications

- `Button`: variants (`primary`, `secondary`, `outline`, `ghost`, `danger`), sizes (`sm`, `md`, `lg`), loading spinner state.
- `ListingCard`: 16:10 image with category pill + availability dot + heart/save toggle button, price (`₹/mo`), title, city/locality, top 3 facility chips.
- `SearchBar`: city/locality input + category select + submit button.
- `FilterSidebar` / `FilterDrawer`: rent min/max, category pills, facility checkboxes, availability toggle, reset button.
- `Badge`: semantic status pill (`available`, `occupied`, `paused`, `pending`, `replied`, `closed`, `reported`).
- `Modal` / `ConfirmDialog`: accessible focus-trapped dialog for delete confirmations, enquiries, and reports.
- `EmptyState` & `SkeletonCard`: consistent visual feedback while loading or when results are empty.

## 8. Responsive & Accessibility Rules

- Breakpoints: Mobile `< 640px`, Tablet `640px–1023px`, Desktop `>= 1024px`.
- Zero horizontal overflow at `360px` viewport width.
- Every icon-only button has an accessible `aria-label`.
- Proper `alt` text for property photos and avatars.
- Color is never the sole indicator of availability/status (always paired with text labels).
- Respect `prefers-reduced-motion` for transitions.
