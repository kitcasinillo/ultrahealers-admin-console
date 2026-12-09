# Agent Long-Term Memory & Discoveries

This file persists key architectural discoveries, long-term project context, and reusable insights gathered over time.

---

## 📌 Active Memories

### MEM-001: Admin Console System Architecture & Setup
- **Date Recorded**: 2026-07-23
- **Source**: Initial Repository Assessment
- **Importance Level**: High
- **Tags**: `[architecture, project-structure, stack]`
- **Summary**: Modern Admin Console web application built with React/TypeScript/Vite.
- **Full Context**:
  - Uses Vite as dev server and build tool.
  - UI styled with Tailwind CSS & PostCSS.
  - Includes user reports, registered user data reporting, and agent persona specifications.
  - Configuration stored in `.env` and `.env.example`.

### MEM-002: Registered Users Auth Report Feature Implementation
- **Date Recorded**: 2026-07-23
- **Source**: `registered-user-report.md` Feature Implementation
- **Importance Level**: High
- **Tags**: `[reports, firebase-auth, user-management, csv-export]`
- **Summary**: Registered user account directory fetched via `/api/users/auth-list` and rendered in `UsersAuthReport.tsx`.
- **Full Context**:
  - Integrated `UsersAuthReport.tsx` component into `UserReport.tsx` under sub-tab "Registered User Accounts (Firebase Auth)".
  - Displays Email, UID, Created Date, Last Sign-In Date, and Email Verification Status.
  - Features real-time search, verification status filter, 5-minute client-side caching, and one-click CSV export via `PapaParse`.

### MEM-003: Self-Hosted Native Web Analytics Platform
- **Date Recorded**: 2026-08-11
- **Source**: `admin-analytics.md` Custom Self-Hosted Web Analytics Implementation
- **Importance Level**: High
- **Tags**: `[analytics, self-hosted, cross-subdomain, ingestion-beacon, admin-dashboard]`
- **Summary**: Custom self-hosted analytics engine replacing legacy third-party Google Analytics across all subdomains.
- **Full Context**:
  - Ingestion API endpoint: `POST /api/v1/analytics/collect` in `backend-server` (`controllers/analyticsController.js`).
  - Native tracking snippet: `public/uh-analytics.js` deployed across `seeker-app`, `healer-app`, and `ultrahealers-admin-console`.
  - Admin UI: `AnalyticsDashboard.tsx` in `src/pages/reports/AnalyticsDashboard.tsx` with date range & subdomain filters, user acquisition metrics (Healers vs Seekers), traffic sources, pageview stats, click interactions, and exit drop-off pages.

### MEM-004: Responsive Mobile Sidebar Navigation Drawer
- **Date Recorded**: 2026-08-19
- **Source**: Sidebar Responsiveness Bug Resolution
- **Importance Level**: High
- **Tags**: `[ui, responsive, sidebar, mobile-drawer, layout]`
- **Summary**: Implemented slide-over mobile navigation drawer & TopBar toggle button for small screens (<768px).
- **Full Context**:
  - `Sidebar.tsx` renders persistent `w-[290px]` layout on `md:` screens, and an animated drawer overlay on smaller screens.
  - `TopBar.tsx` renders a mobile hamburger menu button (`Menu` icon from `lucide-react`) on `md:hidden`.
  - `AdminLayout.tsx` maintains `isMobileOpen` state and automatically closes the drawer on route changes via `useLocation`.

### MEM-005: Top 10 Report Items Stick-on-Click Hover Display
- **Date Recorded**: 2026-08-19
- **Source**: Web Analytics Report UX Polish
- **Importance Level**: Medium
- **Tags**: `[analytics, hover-display, stick-on-click, untruncated-view, positioning]`
- **Summary**: Implemented dynamic top/bottom card positioning and click-to-stick pinned state for Top 10 list items.
- **Full Context**:
  - Implemented in `AnalyticsDashboard.tsx` for Top 10 Pageviews, Top 10 Click Interactions, and Top 10 Drop-off / Exit Pages.
  - Items 1 and 2 (`idx < 2`) render cards below (`top-full mt-1.5`) to prevent header clipping; items 3+ render above (`bottom-full mb-1.5`).
  - Clicking any item pins its display card open with `pinnedItemKey` state and a `Pinned` badge indicator. Removed modal dialogs in favor of this direct card pinning.

### MEM-006: Red Flag Bot & Chat Content Filter (Warn + Flag Mode)
- **Date Recorded**: 2026-11-26
- **Source**: Feature Implementation
- **Importance Level**: High
- **Tags**: `[moderation, red-flags, chat, trust-and-safety, audit-log]`
- **Summary**: Implemented Airbnb-style Warn + Flag chat content filtering across `backend-server`, `seeker-app`, `healer-app`, and `ultrahealers-admin-console`.
- **Full Context**:
  - Backend detector (`backend-server/utils/redFlagDetector.js`) and moderation API (`/api/moderation/red-flags`) store violations in Firestore `red_flag_alerts` regardless of booking payment status.
  - Client chats (`seeker-app` and `healer-app`) show a real-time amber warning banner as users type, preserve existing client-to-RTDB writes, and trigger async `/api/moderation/red-flags/scan` on text sends.
  - Admin Console adds `/moderation/red-flags` (`RedFlagsPage.tsx` + `RedFlagDetailModal.tsx` with RTDB chat transcript viewer), sidebar amber indicator dot (`hasOpenRedFlags`), CSV export, and `"Moderation"` module audit logging in `admin_audit_logs`.

### MEM-007: User Feedback & Feature Request Capture System
- **Date Recorded**: 2026-11-26
- **Source**: Feature Implementation
- **Importance Level**: High
- **Tags**: `[feedback, feature-requests, email-prompts, admin-console, audit-log]`
- **Summary**: Implemented in-app and email-prompt feedback capture across `backend-server`, `seeker-app`, `healer-app`, `retreats-app`, and `ultrahealers-admin-console`.
- **Full Context**:
  - Backend API (`/api/feedback` in `controllers/feedbackController.js` + `routes/feedbackRoutes.js`) stores submissions in Firestore `user_feedback` and logs email prompts in `feedback_prompt_logs` with a 30-day per-user cooldown.
  - Enforces authentication (`userId` required) for `seeker-app` and `healer-app`; allows guest submissions with optional Name/Email for `retreats-app`.
  - Email prompts (`POST /api/feedback/send-prompt` and booking confirmation email footer CTAs in `utils/emailTemplates.js`) follow `LESSON-002` (strict `EMAIL_USER` sender alignment, `replyTo`, no subject emojis) and deep-link to `?feedback=1&source=...`.
  - Admin Console adds `/feedback` (`FeedbackPage.tsx`, `FeedbackDetailModal.tsx`, `SendFeedbackPromptModal.tsx`), sidebar cyan indicator dot (`hasNewFeedback`), CSV export, and `"Feedback"` module audit logging in `admin_audit_logs`.

### MEM-008: Complimentary Booking Perks & Freebies (Sessions + Retreats)
- **Date Recorded**: 2026-11-26
- **Source**: Feature Implementation
- **Importance Level**: Medium
- **Tags**: `[listings, retreats, booking-perks, healer-app, seeker-app, retreats-app]`
- **Summary**: Added optional `bookingPerks: string[]` field to session listings (`listings`) and retreats (`retreat_listings`) for complimentary equipment, freebies, and souvenirs.
- **Full Context**:
  - `healer-app` adds reusable `BookingPerksEditor.jsx` (preset chips + custom input) wired into `CreateListing`, `EditListing`, `CreateRetreat`, and `EditRetreat`.
  - `backend-server` exposes `bookingPerks` in `retreatController.js`, `adminListingsController.js`, and `adminRetreatsController.js`.
  - Displayed on `seeker-app` (`ListingDetail.jsx`, `RetreatDetail.jsx`), `retreats-app` (`RetreatCard.tsx`, `RetreatDetail.tsx`), and `ultrahealers-admin-console` (`ListingDetail.tsx`, `RetreatDetail.tsx`).

### MEM-009: Admin Soft-Delete & Restore for Listings and Retreats
- **Date Recorded**: 2026-12-08
- **Source**: Feature Implementation
- **Importance Level**: High
- **Tags**: `[listings, retreats, soft-delete, restore, booking-validation, audit-log]`
- **Summary**: Implemented soft-delete and restore for both session listings (`listings`) and retreats (`retreat_listings`) with active/unfinished booking validation and historical record preservation.
- **Full Context**:
  - Shared `backend-server/utils/bookingStatus.js` (`isActiveOrUnfinishedBooking`) blocks deletion with `HTTP 409` whenever non-terminal bookings exist (checking both `bookings` and `retreat_bookings` for retreats).
  - Soft-delete stores `previous_status`, `status: 'deleted'`, `is_deleted: true`, `deleted_at`, `deleted_by`, and `deleted_reason`; restore endpoints (`PATCH /api/listings/:id/restore` and `PATCH /api/admin/retreats/:id/restore`) reinstate prior status.
  - Default list views hide deleted items unless explicitly filtering by `Deleted`/`deleted`; `healer-app` filters out deleted items from `getHealerListings` and `getHealerRetreats`; `seeker-app` already restricts to `status === 'active'`.
  - Admin Console (`ListingDetail.tsx`, `RetreatDetail.tsx`, `RetreatsPage.tsx`) shows active-booking warnings, archived banners, reason-enabled delete confirmation, restore dialogs, and logs `DELETE_LISTING`, `RESTORE_LISTING`, `DELETE_RETREAT`, and `RESTORE_RETREAT` to `admin_audit_logs`.

---

## 📥 Template for New Entries

```markdown
### MEM-XXX: [Title of Insight/Discovery]
- **Date Recorded**: YYYY-MM-DD
- **Source**: [e.g., Code Review / User Input / Debugging Session]
- **Importance Level**: [High | Medium | Low]
- **Tags**: `[tag1, tag2]`
- **Summary**: Concise summary of what was discovered or remembered.
- **Full Context**: Detailed context, code snippets, or reference links.
```
