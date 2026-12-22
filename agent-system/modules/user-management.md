# Module Documentation: User Management

---

## 📌 Purpose
The User Management module provides administration for the two core user populations on the UltraHealers platform: **Healers** (holistic practitioners, hosts) and **Seekers** (clients, patients).

---

## 🗂️ Core Files & Location
- **List Pages**:
  - `src/pages/users/Healers.tsx`
  - `src/pages/users/Seekers.tsx`
- **Detail Pages**:
  - `src/pages/users/HealerDetail.tsx`
  - `src/pages/users/SeekerDetail.tsx`
- **Components**: `src/components/DataTable.tsx`, `src/components/StatusBadge.tsx`

---

## ⚡ Features & UI Workflows
1. **Healer Verification Management**: Inspect uploaded credentials, licenses, identity proof, and approve/reject verification status.
2. **Seeker Activity Tracking**: View booking history, spent amount, open disputes, and account status.
3. **Status Control & Soft Deletion**: Toggle active/suspended states and trigger account soft deletion.
4. **Data Filtering, Organizing & Export**: Search by name/email/ID/Stripe account ID, filter by status, tier (Healers), price range (`minPrice`/`maxPrice`), or date range (with validated numeric UTC boundaries), organize/sort users via search bar controls and synced table headers (Name, Tier, Active Status, Price/Earned or Spent, Date) with ascending/descending toggle, and export formula-sanitized organized user lists to CSV.

---

## ⚖️ Business Rules & Safeguards
- Medical notes and private consultation logs for Seekers are restricted from general admin viewing.
- Suspending a Healer automatically unpublishes active retreat listings and halts automated payout releases.

---

## 🔌 API Endpoints & Data Model
- `GET /api/users/healers` – List healers with aggregated booking earnings and filters (`q`, `status`, `subscription`, `verificationStatus`, `startDate`, `endDate`, `minPrice`, `maxPrice`).
- `GET /api/users/healers/:id` – Fetch detailed healer profile, listings, and payout history.
- `PATCH /api/users/healers/:id/suspension` – Suspend or reactivate healer (`{ suspended: boolean, reason?: string | null }`).
- `PATCH /api/users/healers/:id/soft-delete` – Soft-delete or restore healer (`{ deleted: boolean, reason?: string | null }`).
- `GET /api/users/seekers` – List seekers with aggregated booking spend and filters (`q`, `status`, `startDate`, `endDate`, `minPrice`, `maxPrice`).
- `GET /api/users/seekers/:id` – Fetch detailed seeker profile and booking history.
- `PATCH /api/users/seekers/:id/suspension` – Suspend or reactivate seeker (`{ suspended: boolean, reason?: string | null }`).
- `PATCH /api/users/seekers/:id/soft-delete` – Soft-delete or restore seeker (`{ deleted: boolean, reason?: string | null }`).

---

## 🔮 Known Limitations & Extension Points
- Detail pages currently use static mock placeholders for booking history and financial tabs.
- Extension Point: Implement combined "All Users" view with role switcher and unified search.
