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

### MEM-010: Milestone 1 QA-01 to QA-05 Security & Account Lifecycle Hardening
- **Date Recorded**: 2026-12-15
- **Source**: Milestone 1 QA Execution & Remediation (`QA-01`–`QA-05`)
- **Importance Level**: High
- **Tags**: `[security, admin-auth, verification, suspension, deletion, dual-role]`
- **Summary**: Hardened admin authentication, role-scoped verification, server-side suspension/deletion enforcement, and dual-role isolation across `backend-server`, `ultrahealers-admin-console`, `healer-app`, and `seeker-app`.
- **Full Context**:
  - Added `backend-server/middleware/requireAdmin.js` (`verifyIdToken(token, true)` + admin custom claim/allowlist check) and mounted it across all admin route files; wired `Authorization: Bearer` + `401` refresh/logout handling into `ultrahealers-admin-console/src/lib/api.ts`; moved `/unsubscribe` outside `AdminGuard`.
  - Isolated healer vs. seeker verification fields in `adminUsersController.js`, stopped auto-verifying new/upgraded healers in `healer-app`, and filtered unverified/suspended hosts in `retreatController.js` and `seeker-app/src/lib/retreats.js`.
  - Added refresh-token revocation when all roles are restricted, seeker suspension checks on booking/payment/SSO endpoints, active-booking guards & Auth-first deletion order in `permanentDeleteUser`, `*_permanently_deleted` flags to prevent role resurrection, and fail-closed access checks in `seeker-app` & `healer-app`.

### MEM-011: Milestone 1 QA-06 to QA-10 Historical Data, Credentials, Onboarding & Chat Moderation Hardening
- **Date Recorded**: 2026-12-15
- **Source**: Milestone 1 QA Execution & Remediation (`QA-06`–`QA-10`)
- **Importance Level**: High
- **Tags**: `[disputes, credentials, onboarding, chat-safety, moderation, csv-security]`
- **Summary**: Fixed historical dispute name preservation, healer credential privacy/validation, independent seeker onboarding enforcement, chat safety detection accuracy/auth, and chat moderation UX/CSV security.
- **Full Context**:
  - Added `backend-server/middleware/requireAuth.js` for authenticated end-user endpoints (`POST /api/healers/:id/submit-verification` with owner check; `POST /api/moderation/red-flags/scan` enforcing `senderId === req.authUser.uid`).
  - Snapshotted dispute names before dual-role permanent delete return (including `seeker_display_name` + Auth `displayName`), preserved names in `decide()`/`notifyEmail()`, and fixed `BookingDetailsCard.tsx` deleted-seeker link and `listingId`.
  - Removed raw downloadable credential document exposure from `seeker-app/src/pages/HealerProfile.jsx`, added MIME/size/cancel validation in `healer-app/src/components/CredentialDialog.jsx`, enforced `seekerOnboardingComplete` in `seeker-app/src/components/PrivateRoute.jsx`, and hardened `redFlagDetector.js` (URL hostname whitelist, ISO-13616 IBANs, order/booking ID guard, `$cashtag`, international phones) synced across all 3 copies.
  - Neutralized CSV Formula Injection (CWE-1236) in `src/lib/redFlags.ts`, derived `reviewedBy` server-side from `req.adminUser.email`, added standalone Save Notes + action selector in `RedFlagDetailModal.tsx`, and debounced search in `RedFlagsPage.tsx`.

### MEM-012: Milestone 1 QA-11 to QA-16 Feedback, Bookings, Finance Reports & Campaigns Hardening
- **Date Recorded**: 2026-12-15
- **Source**: Milestone 1 QA Execution & Remediation (`QA-11`–`QA-16`)
- **Importance Level**: High
- **Tags**: `[feedback, stripe, bookings, financial-reports, campaigns, security]`
- **Summary**: Fixed feedback rate-limiting/XSS/CSV injection, Stripe Connect `application_fee_amount` & booking verification, financial report date boundaries/commission math/cents-vs-dollars unit bug/auth, and campaign duplicate-send locking/custom-recipient filtering/XSS.
- **Full Context**:
  - `feedbackController.js` & `src/lib/feedback.ts`: added per-IP rate limiting, HTML-escaped email names, derived `reviewedBy`/`sentBy` from `req.adminUser`, and neutralized CSV formula injection.
  - `paymentController.js`, `bookingController.js`, `bookingRoutes.js`, `payoutRoutes.js`: fixed Stripe `application_fee_amount = totalAmount - healerPayout`, verified PaymentIntent status on `createBooking`, mounted `requireAuth`, persisted invite-email flags, and stopped `seeker-app` `Confirmation.jsx` from auto-confirming for healers.
  - `reportsController.js`, `adminFinanceController.js`, `Payments.tsx`, `CommissionTable.tsx`, `PremiumSubscriptionsTable.tsx`, `excelGenerator.ts`: fixed UTC `endDate` (`23:59:59.999Z`), aligned commission rates to 10%/5%, converted dollars↔cents around `calculateCommissionBreakdown`, excluded cancelled/refunded flag-map bookings, migrated finance tables to authenticated `api.get()`, and sanitized Excel formula injection.
  - `campaignController.js`, `CampaignEditor.tsx`, `templateHtml.ts`, `UnsubscribeList.tsx`: added in-flight locks & status guards, excluded soft-deleted/suspended/disabled users from `customRecipients`, HTML-escaped merge tags & template HTML, added missing merge tags, fixed UTC/local date shift on edit, and neutralized unsubscribe CSV formula injection.

### MEM-013: Milestone 1 QA-17, QA-19, QA-21, QA-22 & QA-23 Security, Upload & Email Deliverability Hardening
- **Date Recorded**: 2026-12-15
- **Source**: Milestone 1 Final QA Execution & Remediation (`QA-17`, `QA-19`, `QA-21`, `QA-22`, `QA-23`)
- **Importance Level**: High
- **Tags**: `[security, uploads, notifications, email-deliverability, campaigns, td-08]`
- **Summary**: Completed Milestone 1 QA remediation across security/auth, resumable uploads, Koyeb-resilient signup notifications, RFC 8058 campaign delivery, and campaign audience exclusions.
- **Full Context**:
  - `settingsController.js`, `payoutSettingsRoutes.js`, `payoutController.js`, `healerRoutes.js`, `notificationRoutes.js`, `disputeRoutes.js`, `server.js`: redacted `admin_bootstrap` from public `GET /api/settings`, protected payout/Stripe Connect/notification/dispute routes with `requireAuth`/`requireAdmin` + ownership checks, hardened production CORS & preflight, and handled HTTP 413 cleanly.
  - `healer-app/src/lib/storage.js`, `seeker-app/src/lib/storage.js`, `DisputeCreate.jsx`, `admin-console/src/lib/api.ts`: upgraded to `uploadBytesResumable` with 45s cancelable timeouts & unique paths, fixed dispute evidence `{ party, evidence }` schema, and set Axios `timeout: 30000`.
  - `healer-app/src/lib/n8n.js`, `seeker-app/src/lib/n8n.js`, `config/email.js`, `notificationService.js`, `n8nRoutes.js`: switched to `getApiBaseUrl()` + Bearer token + 3-attempt Koyeb cold-start retries + `keepalive: true`, added SMTP timeouts, and aligned admin signup emails to `LESSON-002`.
  - `campaignController.js`: added RFC 8058 `List-Unsubscribe-Post` + query-token support, plain-text multipart fallback, subject emoji stripping, idempotent unsubscribe replay handling, and profile-existence + role-scoped checks on `customRecipients`.

### MEM-014: CMS User Sorting & Filtering Hardening (Price Aggregation, Date Parsing, CSV Safety)
- **Date Recorded**: 2026-12-22
- **Source**: CMS User Sorting & Filtering QA Test & Remediation
- **Importance Level**: High
- **Tags**: `[user-management, sorting, filtering, bookings, csv-security]`
- **Summary**: Fixed backend date range parsing/validation, added real booking total aggregation and `minPrice`/`maxPrice` filters for Healers and Seekers, made `status`/`subscription` API filters case-insensitive, mapped `stripeAccountId` for search, and added CWE-1236 CSV formula sanitization to `userExports.ts`.
- **Full Context**:
  - `backend-server/controllers/adminUsersController.js`: `listHealers` and `listSeekers` now aggregate non-cancelled/non-refunded `bookings` and `retreat_bookings` totals so list-view `totalEarned`/`totalSpent` match real activity; added `minPrice`/`maxPrice` filtering, numeric timestamp date comparison with `400` validation on invalid dates/prices, case-insensitive `status`/`subscription` filters, and `stripeAccountId` in `mapHealerListItem`.
  - `ultrahealers-admin-console`: Added `Min $` / `Max $` price range inputs to `Healers.tsx` and `Seekers.tsx`, wired query params in `src/lib/users.ts`, and added `sanitizeCsvCell` in `src/lib/userExports.ts`.

### MEM-015: Admin-Deleted Listings Visibility in Healer App & Safe Restore
- **Date Recorded**: 2026-12-22
- **Source**: Listing Deletion Flow Enhancement
- **Importance Level**: High
- **Tags**: `[listings, soft-delete, healer-app, admin-console, free-tier-limit]`
- **Summary**: Updated admin listing soft-deletion to distinguish admin vs. healer deletions (`deleted_by_role`), display admin-deleted listings as disabled **Removed by Admin** cards in `healer-app`, require a deletion reason in Admin Console, and safely restore listings as `Hidden` when a free healer is already at their active listing limit.
- **Full Context**:
  - `backend-server/controllers/adminListingsController.js`: `deleteAdminListing` writes `deleted_by_role: 'admin'`; `restoreAdminListing` clears it and checks free-tier `listing_limit_free` before reinstating `'active'` status (downgrading to `'hidden'` with `restoredAsHiddenDueToLimit: true` if at limit).
  - `backend-server/utils/bookingStatus.js`: Fixed `isActiveOrUnfinishedBooking` to treat flag-map cancellation/refund statuses (`booking-cancelled`, `cancelled-by-healer`, `cancelled-by-seeker`, `refunded`) as terminal.
  - `ultrahealers-admin-console`: `ConfirmModal.tsx` adds `confirmDisabled`; `ListingDetail.tsx` requires a deletion reason with quick preset chips and displays a toast when a listing is safely restored as `Hidden`.
  - `healer-app`: `src/lib/listings.js` and `src/lib/retreats.js` add `isAdminDeletedListing`/`isAdminDeletedRetreat` and write `deleted_by_role: 'healer'` on self-delete; `MyListings.jsx` and `MyRetreats.jsx` render admin-deleted items in a muted **Removed by Admin** section with reason, date, disabled actions, and a Contact Support link (excluded from free slot counts).
  - `backend-server/controllers/adminRetreatsController.js` & `ultrahealers-admin-console/src/pages/retreats/`: Aligned retreat deletion with `deleted_by_role: 'admin'`, added fallback `retreatId` active-booking lookup, exposed `activeBookingCount`/`canDelete` on `listAdminRetreats` to disable delete upfront in `columns.tsx`, and required deletion reason with quick presets alongside typed `DELETE` in `RetreatsPage.tsx` and `RetreatDetail.tsx`.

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
