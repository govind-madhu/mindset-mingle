# Mindset Mingle Local Change Log - 2026-05-17

## Scope

This document summarizes the local work currently present in:

`D:\side-pani\mindset-mingle-upstream-main`

Current local branch:

`local/explore-features-2026-05-16`

Important safety note:

- These changes are local only.
- Nothing was pushed to GitHub by Codex today.
- Nothing was deployed to production by Codex today.
- The production site was only checked with a read-only HTTP header request to understand the redirect issue.

## Current Local Worktree

Tracked files with local changes:

- `next.config.js`
- `src/app/account/bookings/page.tsx`
- `src/app/admin/bookings/page.tsx`
- `src/app/admin/dashboard/page.tsx`
- `src/app/admin/events/page.tsx`
- `src/app/admin/layout.tsx`
- `src/app/admin/page.tsx`
- `src/app/api/admin/events/[id]/route.ts`
- `src/app/api/admin/events/route.ts`
- `src/app/api/bookings/route.ts`
- `src/app/api/events/[id]/route.ts`
- `src/app/event/[id]/page.jsx`
- `src/app/experiences/[id]/page.jsx`
- `src/app/partner/page.tsx`

Untracked local files/folders:

- `Mindset_Mingle_Analytics_Pages_Commission_Dev_Documentation.docx`
- `src/app/api/reviews/`
- `src/app/hosts/`
- `docs/local-change-log-2026-05-17.md`

## Changes Made Today

### 1. Admin and Host Dashboard Cleanup

Files:

- `src/app/admin/layout.tsx`
- `src/app/admin/dashboard/page.tsx`
- `src/app/admin/page.tsx`

Summary:

- Cleaned up the admin/host shell so the sidebar no longer starts underneath the main site navigation.
- Removed the duplicate desktop header row that showed repeated labels such as "Host Studio", "Host Dashboard", and role chips.
- Kept a compact mobile-only admin menu row for smaller screens.
- Slimmed down the dashboard header so the top area is less bulky.
- Added a dashboard period selector with these options:
  - Last 7 days
  - Current month
  - Current quarter
  - Last 6 months
  - Current year
- Dashboard metrics now request analytics using the selected `timeRange`.

### 2. Admin Bookings Page Cleanup

File:

- `src/app/admin/bookings/page.tsx`

Summary:

- Added status summary filter cards for:
  - All
  - Pending
  - Confirmed
  - Completed
  - Cancel requests
  - Cancelled
- Replaced raw uppercase status display with readable labels such as "Confirmed" and "Completed".
- Centralized status label, badge, and dropdown color logic.
- Widened and restyled booking status/payment dropdowns to avoid clipped labels.
- Added a refresh button to reload bookings.
- Removed customer email and phone number from the main booking list/table to make the page fit better.
- Kept customer email and phone number inside the booking details modal.
- Switched the list/table breakpoint so the compact card layout is used until `xl`, reducing horizontal squeeze on medium widths.

### 3. Existing Local Feature Work Still Present

These were already present in this local exploration branch and remain local:

- Shortened "Become a Host" form to collect only high-level host/application details.
- Added public host profile support under `src/app/hosts/`.
- Linked experience and event detail pages to host profiles.
- Added recurring event support in admin event creation/editing using existing event date range data.
- Added website review submission/display support through `src/app/api/reviews/`.
- Updated account bookings to allow reviews for eligible past bookings.
- Added review display to experience/event details.
- Continued commission/analytics/dashboard UI improvements.

## Production Redirect Investigation

No production changes were made.

Finding:

- The live production deployment shown in Vercel is using `www.mindsetmingle.com`.
- A read-only header check showed:

`https://mindsetmingle.com/admin/dashboard` redirects to `https://www.mindsetmingle.com/admin/dashboard`.

- The current `dev/govind` branch contains a `next.config.js` redirect that sends:

`www.mindsetmingle.com` to `mindsetmingle.com`

This creates a possible redirect loop if Vercel/domain settings send non-www to www while app code sends www back to non-www.

Evidence found locally:

- Older repo `D:\side-pani\mindset-mingle` does not contain this redirect in `next.config.js`.
- Current repo `D:\side-pani\mindset-mingle-upstream-main` does contain this redirect.
- The redirect was introduced in commit:

`1ab596a Handover local fixes for Mindset Mingle`

- That commit is included in:
  - `dev/govind`
  - `upstream/dev/govind`
  - `handover/mindsetmingle-local-fixes-2026-05-14`

Conclusion:

- Today's uncommitted local dashboard/bookings changes did not cause the production redirect issue.
- The redirect issue is likely from the earlier handover commit if it was merged into `development` and then into `main`.
- The safest production fix is to make Vercel domain settings and app redirects agree on one canonical domain.
- Since Vercel currently shows `www.mindsetmingle.com`, the likely fix is to remove the app-level `www -> non-www` redirect or reverse it only if the team chooses non-www as canonical.

## 2026-05-18 Push Preparation Update

Before preparing the branch for developer review, the risky app-level redirect was removed locally from:

`next.config.js`

Reason:

- Vercel production currently shows `www.mindsetmingle.com`.
- The previous app-level redirect sent `www.mindsetmingle.com` back to `mindsetmingle.com`.
- Keeping that rule in the review branch could recreate the production redirect loop if merged later.

This change is still local until the branch is pushed.

## Verification Run Today

Commands run successfully after local code changes:

```powershell
npx.cmd tsc --noEmit --pretty false
git diff --check
```

Notes:

- TypeScript check passed.
- `git diff --check` passed.
- Git displayed expected Windows line-ending warnings for existing touched files, but no whitespace errors.

## Recommended Handover Notes For Developer

- Do not deploy the local branch directly without reviewing production-sensitive files.
- Before merging any branch to `development` or `main`, review:
  - `next.config.js`
  - `vercel.json`
  - `src/middleware.ts`
  - auth/login files
  - payment/HDFC routes
  - domain and environment variable changes
- Before production deployment, test redirect behavior for:
  - `https://mindsetmingle.com`
  - `https://www.mindsetmingle.com`
  - `https://mindsetmingle.com/admin/dashboard`
  - `https://www.mindsetmingle.com/admin/dashboard`
- Keep only one canonical domain redirect direction.
