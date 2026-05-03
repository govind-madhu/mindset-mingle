# Mindset Mingle End-Product UAT Benchmark

## Baseline
Use this document as the acceptance benchmark for the test environment before production. The FRD and payment business logic are the primary source of truth. Figma is a visual reference only where it does not conflict with the required flows.

Any item marked as missing, broken, incomplete, or inconsistent with the rules below should be treated as a launch blocker unless product explicitly deprioritizes it.

## 1. Public Website and Discovery

### Required outcomes
- Homepage loads without fatal frontend errors on desktop, mobile, and tablet.
- Header, footer, country selector, and primary navigation work correctly.
- Public navigation exposes at least `Home`, `Explore`, `Become Host`, and `Login/Signup`.
- Homepage supports search by destination, category, or keyword.
- Homepage surfaces curated sections such as upcoming events and popular experiences if included in the current build.
- Explore supports filtering by destination, category, price, date, and duration.
- Explore supports sorting by relevance, price, newest, and popularity where offered in UI.
- Empty states are graceful and never render blank or broken pages.

### Acceptance checks
- Navigation links open the correct pages and return the user to a stable state.
- Search accepts valid input and handles no-result queries cleanly.
- Filters can be combined and cleared.
- Sorting changes result order and persists appropriately with filters.
- Cards and sections remain responsive across desktop, mobile, and tablet targets.

## 2. Authentication and User Account

### Required outcomes
- End users can sign up with required fields.
- Email verification works if verification is enabled.
- Login and logout work for every active role.
- Password reset uses valid live URLs and not localhost.
- Validation blocks invalid input and highlights mandatory fields.
- Any social login shown in UI is fully working, otherwise it must not be exposed.
- End users can view and edit profile details, preferences, and profile image if profile image is in scope.

### Acceptance checks
- Signup rejects invalid email and weak password values.
- Verification links and reset links resolve to the correct deployed environment.
- Invalid credentials do not leak account existence.
- Logged-out users cannot access protected pages directly.
- Profile edits persist and render correctly after reload.

## 3. Experience and Event Consumption

### Required outcomes
- Users can open experience or event detail pages from homepage and explore results.
- Detail pages show title, description, media, location, pricing, duration, inclusions, and availability.
- Package or variant changes update price, inclusions, and slot availability correctly.
- Booking forms validate date, time, participant count, and required notes or requests.
- Host profile, map, ratings, and reviews are present if they are in current scope.

### Acceptance checks
- Each detail page has a stable media gallery with fallback behavior.
- Variant selection never leaves stale price or availability data onscreen.
- Sold-out or invalid combinations are blocked with a clear message.
- Booking inputs reject invalid counts or incomplete selections.

## 4. Booking and Payment Flow

### Required outcomes
- Booking supports both `Advance Payment` and `Full Payment` when configured.
- Advance payment charges only the configured commission or advance percentage online.
- Remaining balance is clearly shown for advance-payment bookings.
- Full payment charges 100 percent online and records commission and host net correctly.
- Success, failure, and timeout states do not create duplicate bookings or charges.
- Booking states support at least `Pending`, `Confirmed`, `Cancelled`, `Completed`, and `Refunded`.
- Users can view booking history and booking status in their dashboard.
- Host confirmation logic works, including auto-cancel or refund behavior if that SLA exists.
- Refund requests follow refundable and non-refundable rules consistently across user, host, and admin views.

### Acceptance checks
- Payment success creates exactly one booking and one correct transaction record.
- Payment failure creates no confirmed booking and allows a retry path.
- Payment timeout does not create double charges or inconsistent status.
- Commission values align with configured percentages.
- Refund logic updates booking status, payout implications, and audit visibility.

## 5. Admin and Operational Roles

### Required outcomes
- Admin can manage users, roles, homepage or content areas, payment configuration, and reporting.
- Country Head is restricted to assigned country and can manage only that scope.
- Location Head is restricted to assigned location and can manage only that scope.
- Lower roles cannot access higher-scope settings, analytics, or commission controls.
- Dashboards reflect scoped data correctly for Admin, Country Head, and Location Head.

### Acceptance checks
- Admin can create Country Head, Location Head, and Host accounts.
- Country Head can create Location Heads and Hosts only within assigned country.
- Location Head can create Hosts only within assigned location.
- Scoped users cannot see data outside their area through UI, filters, URLs, or direct navigation.

## 6. Host Workflow

### Required outcomes
- Public `Become Host` entry point opens and submits correctly if host self-registration is active.
- Admin, Country Head, or Location Head can create host accounts according to hierarchy rules.
- Host first-login flow supports password setup and profile completion where applicable.
- Hosts can create experiences with basic info, media, pricing, packages, and availability.
- Experiences begin in `Draft` or equivalent editable state before approval if approval workflow is required.
- Host submit-for-approval flow exists if approval is part of the operating model.
- Approved experiences can be activated, deactivated, and reactivated correctly.
- Public visibility follows experience status correctly.
- Hosts can view bookings, statuses, and earnings.

### Acceptance checks
- New host accounts land in the correct role-specific dashboard.
- Experience create and edit flows persist data correctly.
- Approval status and comments are visible to hosts.
- Inactive experiences disappear from public discovery and cannot be booked.

## Role-Based Acceptance Matrix

### End User
- Register, verify, log in, reset password, edit profile.
- Search and explore experiences.
- Open detail page and select package.
- Make advance-payment booking.
- Make full-payment booking.
- View booking history and status.
- Request refund for eligible booking.
- See correct confirmations and notifications.

### Host
- Access host account and complete profile.
- Create, edit, submit, activate, deactivate, and reactivate experiences.
- View approval status and comments.
- Manage bookings and view earnings or net payout values.

### Location Head
- Create hosts only for assigned location.
- View only assigned-location hosts, experiences, bookings, and analytics.
- No access to country or global controls.

### Country Head
- Create location heads and hosts only within assigned country.
- View only country-scoped analytics, locations, and users.
- No access to global-only settings unless explicitly allowed.

### Admin
- Create country heads, location heads, and hosts.
- Configure payment options, commission percentages, and refund rules.
- Manage homepage or content curation if included.
- View platform-wide reports, transactions, and payout information.

## Launch Blockers
- Broken login, signup, password reset, or verification links.
- Role leakage where users can see or act outside their scope.
- Inability to create or manage hosts or experiences according to hierarchy.
- Missing or broken advance-payment and full-payment logic.
- Incorrect commission, payout, or refund calculations.
- Experience status not matching public visibility.
- Broken booking state transitions.
- Payment success or failure creating inconsistent booking data.
- Localhost links in emails or user flows.
- Fatal frontend errors in any core journey.

## Classification Rules
- `FRD violation`: feature or behavior contradicts the functional requirements.
- `Payment-logic violation`: booking, commission, payout, or refund behavior contradicts the payment flow document.
- `Visual deviation only`: UI differs from Figma but business behavior is intact.
- `Accepted product change`: behavior differs from older references and has been explicitly approved by product or dev.

## Assumptions
- FRD and payment-flow documents override older prototype details when they conflict.
- Affiliate features are secondary and required only if present in current build scope.
- Social login is required only if exposed in UI or explicitly committed for launch.
- Visual differences from Figma are acceptable if the core flow and business rules remain intact.
