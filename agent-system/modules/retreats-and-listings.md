# Module Documentation: Retreats & Listings

---

## 📌 Purpose
The Retreats & Listings module allows administrators to inspect, moderate, approve, or reject wellness retreats, workshops, and therapy session listings submitted by Healers.

---

## 🗂️ Core Files & Location
- **List Pages**:
  - `src/pages/retreats/Retreats.tsx`
  - `src/pages/listings/Listings.tsx`
- **Detail Pages**:
  - `src/pages/retreats/RetreatDetail.tsx`
  - `src/pages/listings/ListingDetail.tsx`

---

## ⚡ Features & UI Workflows
1. **Multi-Step Approval Queue**: Review submitted retreat details (title, description, itinerary, location, pricing, capacity, images).
2. **Approval / Rejection Dialog**: Approve listing for public search or reject with structured feedback notes sent to the Healer.
3. **Status Toggle & Soft Delete / Restore**: Temporarily hide/unpublish, soft-delete (with active/unfinished booking guard and optional reason), or restore listings and retreats while keeping historical booking records and enrollments viewable. Deleted items are hidden from default list views and filterable via the `Deleted` status.
4. **Enrollment Inspection**: View current seeker bookings and capacity utilization per retreat.

---

## ⚖️ Business Rules & Safeguards
- Published retreats cannot have their base price modified if active paid bookings exist.
- Rejection of a retreat requires an administrative rationale entry in `admin_audit_logs`.
- Session listings and retreats cannot be deleted if they have any active or unfinished booking (`HTTP 409 Conflict`). Deletion uses soft-delete (`status: 'deleted'`, `is_deleted: true`, `deleted_by_role: 'admin'`, `previous_status` preserved) so historical bookings remain viewable and items can be restored.
- Admin-deleted session listings and retreats remain visible to the owning healer in `healer-app` under a disabled **Removed by Admin** section (showing the required deletion reason and a Contact Support link, excluded from the free-tier active listing limit), while healer-deleted items remain hidden. Restoring a session listing for a free healer already at their active listing limit safely restores it as `Hidden`.
- Retreat active-booking guards query `bookings.listingId`, `retreat_bookings.retreatListingId`, and `retreat_bookings.retreatId`, and expose `activeBookingCount` on `GET /api/admin/retreats` so both the list dropdown and detail page disable deletion upfront when active bookings exist.

---

## 🔌 API Endpoints & Data Model
- `GET /api/listings` – List session listings (hides `Deleted` by default unless `status=Deleted`).
- `GET /api/listings/:id` – Fetch listing detail with `activeBookingCount`, `canDelete`, and historical bookings.
- `PATCH /api/listings/:id/status` – Update listing status (blocked on deleted listings until restored).
- `DELETE /api/listings/:id` – Soft-delete listing (returns `409 Conflict` if active/unfinished bookings exist).
- `PATCH /api/listings/:id/restore` – Restore soft-deleted listing to its `previous_status` (fallback `hidden`).
- `GET /api/admin/retreats` – Fetch list of retreats (hides `deleted` by default unless `status` includes `deleted`).
- `GET /api/admin/retreats/:id` – Fetch retreat details, `activeBookingCount`, `canDelete`, & enrolled seekers.
- `PATCH /api/admin/retreats/:id/approve` – Approve retreat listing.
- `DELETE /api/admin/retreats/:id` – Soft-delete retreat (checks both `bookings` and `retreat_bookings`; returns `409` if active/unfinished bookings exist).
- `PATCH /api/admin/retreats/:id/restore` – Restore soft-deleted retreat to its `previous_status` (fallback `inactive`).

---

## 🔮 Known Limitations & Extension Points
- `Listings.tsx` page currently relies on mock arrays in the page file.
- Extension Point: Add scheduled publishing, media library tooling, and content revision history.
