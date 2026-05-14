# Mindset Mingle - Complete Project Documentation

Last reviewed locally: 2026-05-11

Reviewed codebase: `mindset-mingle-upstream-main`

Reviewed production branch: `upstream/main` at commit `698f979`

Important safety note: this document was created from a local inspection copy. No GitHub repository or production deployment was changed.

---

## 1. Executive Summary

Mindset Mingle is a marketplace-style web application for discovering and booking experiences and events. It supports customer accounts, host onboarding, admin-managed countries and locations, experience/event creation, payments, booking management, commissions, media uploads, and transactional email notifications.

The application is a Next.js App Router project. The frontend pages and backend API routes live in the same repository. Data is stored in PostgreSQL through Prisma. Media is uploaded primarily to Google Cloud Storage. Authentication uses both NextAuth Google OAuth and a custom email/password JWT flow. Payments currently support HDFC SmartGateway and still retain Razorpay fallback/legacy paths.

Production has been observed running on Vercel from GitHub branch `main`, with the website domain `mindsetmingle.com`. Vercel production logs shared during the investigation showed deployment from commit `698f979`.

The most important operational finding is that HDFC is the intended production gateway, but the code defaults to Razorpay unless `PAYMENT_GATEWAY_PROVIDER=HDFC` is set, and HDFC defaults to the UAT base URL unless `HDFC_BASE_URL=https://smartgateway.hdfc.bank.in` is set. This should be checked in production before relying on live transactions.

---

## 2. Repository And Branches

### 2.1 Remotes In The Local Inspection Clone

The local inspection clone has two remotes:

```text
origin   https://github.com/Govind05011995/mindset-mingle.git
upstream https://github.com/mindsetmingle/mindset-mingle.git
```

Use `upstream` when you mean the Mindset Mingle production GitHub repository.

Do not push to `upstream` unless you intentionally want to affect the production repository workflow.

### 2.2 Production Repository

Production GitHub repository:

```text
https://github.com/mindsetmingle/mindset-mingle.git
```

Production branch observed in Vercel:

```text
main
```

Production commit observed in Vercel logs:

```text
698f979
```

### 2.3 Remote Branches Observed

At review time, the important upstream branches were:

```text
upstream/main        698f979
upstream/development 48cf47b
upstream/dev-0.0.1   dd4e417
upstream/Dev-0.0.2   773c113
upstream/dev/gcloud  0baa2c8
```

Current flow appears to be:

```text
Dev-0.0.2 -> dev-0.0.1 -> development -> main
```

The local inspection copy was switched to detached `upstream/main` to document the production branch without creating a local branch or touching GitHub.

---

## 3. High-Level Architecture

```text
Browser
  |
  | Next.js pages and React components
  v
Next.js App Router on Vercel
  |
  | API routes under src/app/api
  v
Application services
  |-- Prisma ORM -> PostgreSQL
  |-- NextAuth -> Prisma sessions + Google OAuth
  |-- Custom JWT auth -> auth-token cookie
  |-- Nodemailer SMTP -> transactional emails
  |-- HDFC SmartGateway -> live/uat payment sessions
  |-- Razorpay -> legacy/fallback payment path
  |-- Google Cloud Storage -> uploaded media
```

The app is mostly a monolith:

- Frontend pages live under `src/app`.
- Backend API endpoints live under `src/app/api`.
- Shared server utilities live under `src/lib`.
- Shared UI components live under `src/components`.
- Database schema and migrations live under `prisma`.

---

## 4. Technology Stack

### 4.1 Runtime And Frameworks

- Next.js `14.2.30`
- React `18.3.1`
- TypeScript
- App Router
- Tailwind CSS
- Framer Motion
- Radix UI primitives

### 4.2 Backend And Data

- Prisma `6.16.2`
- PostgreSQL via `NETLIFY_DATABASE_URL_UNPOOLED`
- NextAuth `4.24.11`
- Custom JWT auth through `jsonwebtoken`
- Password hashing with `bcryptjs`
- Zod validation in selected endpoints

### 4.3 Integrations

- HDFC SmartGateway for current intended payments
- Razorpay retained as fallback/legacy payment path
- Nodemailer SMTP for transactional email
- Google OAuth through NextAuth
- Google Cloud Storage for uploads
- Cloudinary helper files still exist for backwards compatibility or older upload paths

### 4.4 Deployment Tooling Present In Repo

- Vercel production deployment is the currently observed setup.
- `dockerfile` exists for standalone/container deployment.
- `cloudbuild.yaml` exists for Google Cloud Build/Cloud Run style deployment.
- `next.config.js` uses `output: 'standalone'`.
- `next.config.mjs` also exists and appears older/stale compared with `next.config.js`.

---

## 5. Production Setup

### 5.1 Observed Production Hosting

Production is hosted on Vercel.

Evidence from shared production logs:

```text
Running build in Washington, D.C., USA (East) - iad1
Cloning github.com/mindsetmingle/mindset-mingle
Branch: main
Commit: 698f979
Running "vercel build"
```

Production domain:

```text
https://mindsetmingle.com
```

### 5.2 Production Build

Vercel runs:

```bash
vercel build
```

`package.json` also defines:

```bash
npm run build
npm run start
npm run dev
npm run seed
npm run migrate-passwords
npm run prisma
```

`postinstall` runs:

```bash
prisma generate
```

### 5.3 Production Database

Prisma datasource:

```prisma
datasource db {
  provider = "postgresql"
  url      = env("NETLIFY_DATABASE_URL_UNPOOLED")
}
```

The environment variable name is misleading because production is observed on Vercel. Treat `NETLIFY_DATABASE_URL_UNPOOLED` as the app's PostgreSQL connection string, not as proof that the app is deployed on Netlify.

The existing `DEPLOYMENT.md` mentions Neon. Confirm the actual provider from the hosting/database dashboard before doing database operations.

### 5.4 Production Environment Variables

Critical production variables:

```text
NETLIFY_DATABASE_URL_UNPOOLED
NEXTAUTH_SECRET
NEXTAUTH_URL
NEXT_PUBLIC_APP_URL
JWT_SECRET
GOOGLE_CLIENT_ID
GOOGLE_CLIENT_SECRET
PAYMENT_GATEWAY_PROVIDER
HDFC_API_KEY
HDFC_MERCHANT_ID
HDFC_RESELLER_ID
HDFC_PAYMENT_PAGE_CLIENT_ID
HDFC_BASE_URL
HDFC_WEBHOOK_USERNAME
HDFC_WEBHOOK_PASSWORD
HDFC_RESPONSE_KEY
SMTP_HOST
SMTP_PORT
SMTP_USER
SMTP_PASS
SMTP_FROM
ADMIN_NOTIFICATION_EMAILS
SUPPORT_EMAIL
SUPPORT_PHONE
GCP_PROJECT_ID
GCS_BUCKET_NAME
GCP_SERVICE_ACCOUNT_KEY
```

Optional or legacy variables still referenced:

```text
RAZORPAY_KEY_ID
RAZORPAY_KEY_SECRET
SMTP_FROM_EMAIL
SMTP_FROM_NAME
SMTP_SECURE
CLOUDINARY_CLOUD_NAME
NEXT_PUBLIC_CLOUDINARY_CLOUD
CLOUDINARY_UNSIGNED_PRESET
CLOUDINARY_UPLOAD_PRESET
CLOUDINARY_API_KEY
CLOUDINARY_API_SECRET
CLOUDINARY_FOLDER
GOOGLE_APPLICATION_CREDENTIALS
HDFC_SANDBOX_BASE_URL
HDFC_RETURN_DEBUG
HDFC_WEBHOOK_DEBUG
ADVANCE_PAYMENT_PERCENT
NEXTAUTH_DEBUG
NEXT_PUBLIC_BASE_URL
```

### 5.5 Production Checks To Run In Vercel

Confirm these in Vercel project settings:

- `PAYMENT_GATEWAY_PROVIDER` is set to `HDFC` for Production.
- `HDFC_BASE_URL` is set to `https://smartgateway.hdfc.bank.in` for Production.
- No production override points to `https://smartgateway.hdfcuat.bank.in`.
- `SMTP_FROM` is set, because the current mailer uses `SMTP_FROM || SMTP_USER`.
- `ADMIN_NOTIFICATION_EMAILS` is set if host application admin emails should be sent to a specific admin list.
- SMTP variables are scoped to Production, not only Preview.
- GCS variables are scoped to Production if image uploads happen from production.

---

## 6. Folder Structure

Important top-level files and folders:

```text
src/app                  Next.js App Router pages and API routes
src/app/api              Backend API endpoints
src/components           Shared React components
src/components/admin     Admin-only React components
src/hooks                Client hooks for auth/logout/session sync
src/lib                  Shared server/client utilities
src/types                TypeScript declaration extensions
src/data                 Static location/country data helpers
prisma/schema.prisma     Database schema
prisma/migrations        Database migrations
prisma/seed.ts           Destructive demo seed script
public                   Static files and older uploaded assets
docs                     Architecture and operational documentation
scripts                  One-off migration/maintenance scripts
dockerfile               Standalone container build
cloudbuild.yaml          Google Cloud Build config
DEPLOYMENT.md            Older production deployment notes
```

Important shared libraries:

```text
src/lib/prisma.ts                  Prisma singleton
src/lib/auth.ts                    NextAuth configuration
src/lib/apiAuth.ts                 Server API auth resolver
src/lib/auth-utils.ts              Server auth helper
src/lib/adminAuth.ts               Client-side admin auth helper
src/lib/mailer.ts                  Nodemailer SMTP wrapper
src/lib/bookingNotifications.ts    Email template and notification functions
src/lib/paymentGateway.ts          HDFC/Razorpay gateway selection and clients
src/lib/hdfcOrderStatusLog.ts      HDFC gateway response snapshots
src/lib/storage.ts                 Google Cloud Storage upload/delete helpers
src/lib/cloudinary.ts              Legacy Cloudinary helper
src/lib/commissionCalculation.ts   Commission creation logic
```

---

## 7. Frontend Application

### 7.1 Public Pages

Important public routes:

```text
/                         Landing/home
/home                     Home page component wrapper
/explore                  Discovery page
/experiences              Experience listing
/experiences/[id]         Experience detail and booking
/events                   Event listing
/event/[id]               Event detail and booking
/destinations             Destination listing
/country/[id]             Country page
/location                 Location page
/about                    About page
/contact                  Contact page
/partner                  Partner/host information page
```

### 7.2 Auth Pages

```text
/auth/login
/auth/signup
/auth/register
/auth/error
/auth/verify-email
/auth/verify-email-pending
/auth/forgot-password
/reset-password
/unauthorized
```

### 7.3 Account Pages

```text
/account/profile
/account/bookings
/account/saved
/account/saved-events
/account/commissions
```

### 7.4 Admin Pages

```text
/admin
/admin/dashboard
/admin/analytics
/admin/users
/admin/countries
/admin/sublocations
/admin/experiences
/admin/events
/admin/packages
/admin/bookings
/admin/commissions
```

### 7.5 Booking UI

Core booking component:

```text
src/components/BookingBtn.jsx
```

What it does:

- Requires login before payment.
- Supports `FULL`, `ADVANCE`, and `BOTH` payment modes.
- Computes immediate pay amount.
- Opens HDFC redirect flow when `/api/order` returns `gateway: 'HDFC'`.
- Opens Razorpay checkout when `/api/order` returns Razorpay order details.
- Shows a booking confirmation modal after successful payment.
- Requires a phone number before starting payment.
- Saves phone number through `/api/user/phone`.

Important current limitation:

- The phone modal saves `User.phone`, but the booking payload currently does not reliably add `customerPhone` into `bookingData`.
- HDFC session creation only sends `customer_phone` if `bookingData.customerPhone` exists.
- Result: the app enforces phone collection, but HDFC may still receive no customer phone unless the booking payload is updated to include it from session/cookie/user data.

---

## 8. Backend API Surface

### 8.1 Auth APIs

```text
GET  /api/auth/[...nextauth]
POST /api/auth/login
POST /api/auth/logout
POST /api/auth/register
GET  /api/auth/check-email
GET  /api/auth/verify-email
POST /api/auth/verify-email
POST /api/auth/resend-verification
POST /api/auth/forgot-password
POST /api/auth/password-reset
POST /api/auth/reset-password
POST /api/auth/verify-reset-token
```

### 8.2 Account APIs

```text
GET   /api/account/profile
PATCH /api/account/profile
POST  /api/account/profile/upload
GET   /api/account/saved
POST  /api/account/saved
DELETE /api/account/saved
GET   /api/account/saved-events
POST  /api/account/saved-events
DELETE /api/account/saved-events
PUT   /api/user/phone
```

### 8.3 Catalog APIs

```text
GET    /api/countries
POST   /api/countries
PUT    /api/countries
DELETE /api/countries
POST   /api/countries/upload
PUT    /api/countries/upload
GET    /api/countries-with-locations
GET    /api/locations
POST   /api/locations
PUT    /api/locations
DELETE /api/locations
GET    /api/locations/[id]
PUT    /api/locations/[id]
DELETE /api/locations/[id]
GET    /api/locations/upload
POST   /api/locations/upload
PUT    /api/locations/upload
```

### 8.4 Experience APIs

```text
GET    /api/experiences
POST   /api/experiences
PUT    /api/experiences
DELETE /api/experiences
GET    /api/experiences/[id]
PUT    /api/experiences/[id]
DELETE /api/experiences/[id]
GET    /api/experiences/cards
GET    /api/experiences/featured
POST   /api/experiences/upload
PUT    /api/experiences/upload
POST   /api/experiences/create
PUT    /api/experiences/create
```

There are two creation/update patterns:

- `/api/experiences/upload` handles multipart upload and database work.
- `/api/experiences/create` expects images to already be uploaded, then creates database records and rolls back GCS files on failure.

### 8.5 Event APIs

```text
GET    /api/events
POST   /api/events
GET    /api/events/[id]
PATCH  /api/events/[id]
DELETE /api/events/[id]
GET    /api/events/upcoming
GET    /api/events/types
GET    /api/events/test
GET    /api/events/debug
POST   /api/events/upload
PUT    /api/events/upload
POST   /api/events/create
PUT    /api/events/create
```

Like experiences, events also have both multipart upload and pre-uploaded image create/update paths.

### 8.6 Booking And Payment APIs

```text
POST /api/order
POST /api/order/verify
GET  /api/order/hdfc/return
POST /api/order/hdfc/return
POST /api/order/hdfc/webhook
GET  /api/booking/confirmation
GET  /api/bookings
POST /api/bookings
GET  /api/bookings/[id]
PATCH /api/bookings/[id]
DELETE /api/bookings/[id]
POST /api/bookings/[id]/payment-status
GET  /api/bookings/[id]/receipt
```

### 8.7 Admin APIs

```text
GET   /api/admin/analytics
GET   /api/admin/users
POST  /api/admin/users
PUT   /api/admin/users/[id]
DELETE /api/admin/users/[id]
POST  /api/admin/users/upload
GET   /api/admin/hierarchy
GET   /api/admin/host-approvals
PUT   /api/admin/host-approvals/[id]
GET   /api/admin/events
POST  /api/admin/events
GET   /api/admin/events/[id]
PATCH /api/admin/events/[id]
DELETE /api/admin/events/[id]
GET   /api/admin/experiences/list
GET   /api/admin/packages
POST  /api/admin/packages
PUT   /api/admin/packages/[id]
DELETE /api/admin/packages/[id]
PATCH /api/admin/bookings/[id]
GET   /api/admin/commissions
PATCH /api/admin/commissions
POST  /api/admin/commissions/recalculate
PATCH /api/admin/payments/[id]
GET   /api/admin/payments/[id]/hdfc-order-status
```

### 8.8 Partner/Host APIs

```text
POST /api/partners/hosts
GET  /api/partners/hosts
PUT  /api/partners/hosts
```

### 8.9 Storage APIs

```text
GET  /api/cloudinary/sign
POST /api/storage/signed-url
```

Cloudinary naming remains, but the current upload architecture is mainly GCS.

---

## 9. Database Model

### 9.1 Core Models

The Prisma schema includes:

```text
User
Role
Country
Location
Highlight
Experience
ExperiencePackage
Partner
ExperienceAvailability
Event
Booking
Payment
Commission
Affiliate
AffiliateTracking
Media
Review
SavedExperience
SavedEvent
PasswordResetToken
Account
Session
VerificationToken
PendingOrder
```

### 9.2 Important Enums

```text
PartnerStatus: PENDING, APPROVED, REJECTED
UserRole: ADMIN, COUNTRY_HEAD, SUBLOCATION_PARTNER, HOST, CUSTOMER
Status: ACTIVE, INACTIVE, DRAFT, PENDING, REJECTED
BookingStatus: PENDING, CONFIRMED, COMPLETED, CANCELLED
MediaType: IMAGE, VIDEO, THUMBNAIL
PaymentMethod: FULL, ADVANCE, BOTH
```

### 9.3 User Model

`User` stores:

- profile fields such as name, email, phone, DOB, address, bio, profile picture
- password hash for custom email/password login
- role relation
- country/location assignment fields
- commission percentage
- email verification token/expiry
- status
- partner relation
- created/updated audit relations

### 9.4 Experience Model

`Experience` stores:

- title, description, short description
- optional venue link
- price, category, language, duration
- max participants
- status and deactivation state
- host, country, and location relations
- includes, highlights, requirements, itinerary
- payment method
- media relation
- packages and availability
- saved experiences and bookings

### 9.5 Event Model

`Event` stores:

- numeric event id
- title, description, date/time, and date ranges
- location and host
- price, type, max participants
- agenda, includes, venue, duration, age limit, location link
- status
- payment method
- thumbnail/image fields
- media, reviews, saved events, and bookings

### 9.6 Booking Model

`Booking` stores:

- user id
- experience id or event id
- optional package id
- date and time
- participant count
- booking status
- cancellation fields
- total price
- `razorpayOrderId`, which is now used as a generic gateway order id for both Razorpay and HDFC
- payment relation
- commission relation

Important current mismatch:

- Some current HDFC webhook code tries to create bookings with `paymentOption`, `advancePercent`, `customerEmail`, and `customerPhone`.
- These fields are not present in the current Prisma `Booking` model.
- This is a likely runtime or build-time problem for the webhook booking-creation path unless another migration exists outside the reviewed schema.

### 9.7 Payment Model

`Payment` stores:

- booking id
- amount paid
- payment method string, for example `hdfc`, `razorpay`, or `free`
- status, for example `PENDING`, `PAID`, `PAID_ADVANCE`, `CANCELLED`
- refund flag
- gateway order id and payment id in legacy Razorpay-named columns
- payment type, for example `FULL` or `ADVANCE`
- remaining amount
- raw/summarized gateway response JSON

### 9.8 PendingOrder Model

`PendingOrder` stores temporary booking intent before paid payment succeeds:

- gateway order id
- serialized booking data
- amount
- created timestamp
- expiry timestamp

This model is central to the newer payment flow: for paid bookings, the app stores a pending order first and creates the booking only after payment success.

---

## 10. Authentication Architecture

### 10.1 NextAuth Google OAuth

Main config:

```text
src/lib/auth.ts
```

NextAuth uses:

- Google provider
- Prisma adapter
- database session strategy
- custom session callback to attach role and assignment data

OAuth-created users are assigned the `CUSTOMER` role if they do not already have a role.

### 10.2 Custom Email/Password Auth

Main routes:

```text
POST /api/auth/register
POST /api/auth/login
POST /api/auth/logout
```

Custom auth uses:

- `bcryptjs` for password hashing
- `jsonwebtoken` for JWT creation
- `auth-token` HttpOnly cookie
- `user` readable cookie for UI state
- email verification before login

### 10.3 Unified API Auth

Main helper:

```text
src/lib/apiAuth.ts
```

`getApiUser()` resolves a user in this order:

1. NextAuth session token from database.
2. Custom `auth-token` JWT cookie.
3. Fallback readable `user` cookie, with database lookup.

This allows APIs to support both Google OAuth and custom email/password users.

### 10.4 Middleware

Current middleware allows requests through:

```text
src/middleware.ts
```

It matches admin/auth paths, but does not enforce access. Auth enforcement happens in page components and API route handlers.

---

## 11. Roles And Permissions

Primary roles:

```text
ADMIN
SUPER_ADMIN
COUNTRY_HEAD
SUBLOCATION_PARTNER
HOST
CUSTOMER
```

`SUPER_ADMIN` is checked in several code paths, but it is not part of the Prisma `UserRole` enum or seed role list. Because roles are stored in the `Role` table, it may still work if a `SUPER_ADMIN` role row exists in production.

General permission model:

- `ADMIN` and `SUPER_ADMIN` have broad access.
- `COUNTRY_HEAD` can manage assigned country scope.
- `SUBLOCATION_PARTNER` can manage assigned location scope.
- `HOST` can create/manage own host content.
- `CUSTOMER` books experiences/events and manages account data.

Important helper:

```text
src/lib/apiAuth.ts
```

This helper includes `canModifyUser()` rules:

- Admin can modify anyone.
- Country head cannot modify admins, super admins, or other country heads.
- Sublocation partner can modify hosts only.

---

## 12. Booking And Payment Architecture

### 12.1 Gateway Selection

Main file:

```text
src/lib/paymentGateway.ts
```

Gateway selection:

```text
PAYMENT_GATEWAY_PROVIDER=HDFC -> HDFC
anything else or missing       -> RAZORPAY
```

This is important: HDFC is not the default. Production must explicitly set `PAYMENT_GATEWAY_PROVIDER=HDFC`.

### 12.2 HDFC Base URL Selection

The HDFC client uses:

```text
HDFC_BASE_URL
else HDFC_SANDBOX_BASE_URL
else https://smartgateway.hdfcuat.bank.in
```

Production should use:

```text
https://smartgateway.hdfc.bank.in
```

If `HDFC_BASE_URL` is missing, the app falls back to UAT.

### 12.3 Current Paid Booking Flow

For paid bookings:

1. User clicks booking button.
2. `BookingBtn` requires login.
3. `BookingBtn` checks whether a phone exists.
4. If phone is missing, `PhoneNumberModal` collects it and saves it to `User.phone`.
5. Client posts to `POST /api/order`.
6. Server authenticates using `getApiUser`.
7. Server validates amount by recalculating amount from database.
8. Server validates event capacity if booking an event.
9. Server creates a `PendingOrder` with booking data and gateway order id.
10. Server creates an HDFC session or Razorpay order.
11. Customer pays through gateway.
12. HDFC return route or webhook receives the result.
13. If payment succeeded, booking is created from `PendingOrder`.
14. Payment row is created or updated.
15. Pending order is deleted.
16. Confirmation email is sent in the HDFC return route.
17. UI receives redirect query params and shows confirmation modal.

### 12.4 Free Booking Flow

If effective amount is zero:

1. `/api/order` creates the booking immediately.
2. Booking status is `CONFIRMED`.
3. Payment row is created with amount `0`, method `free`, status `PAID`.
4. API returns `freeBooking: true`.

### 12.5 HDFC Return Route

Main file:

```text
src/app/api/order/hdfc/return/route.ts
```

Responsibilities:

- Accept GET or POST callback from HDFC.
- Extract order id.
- Verify response signature if `HDFC_RESPONSE_KEY` is configured.
- Fetch authoritative order status from HDFC API.
- Classify payment result as `success`, `pending`, or `cancelled`.
- Create booking from `PendingOrder` on success.
- Create or update payment row.
- Delete `PendingOrder`.
- Send booking confirmation email on success.
- Redirect back to the experience/event page with payment result params.

### 12.6 HDFC Webhook Route

Main file:

```text
src/app/api/order/hdfc/webhook/route.ts
```

Responsibilities:

- Require Basic Auth using `HDFC_WEBHOOK_USERNAME` and `HDFC_WEBHOOK_PASSWORD`.
- Parse HDFC payload.
- Locate `PendingOrder` or existing booking by order id.
- Create booking on successful payment.
- Create or update payment row.
- Delete pending order on success or cancelled/pending result.
- Return 200 for handled/malformed-but-acknowledged webhook cases.

Important current gaps:

- The webhook success path does not send `sendBookingConfirmedNotification`.
- The webhook success path appears to create `Booking` fields not present in Prisma schema.
- If only the webhook succeeds and the user never returns through the HDFC return route, confirmation email may not be sent.
- HDFC success paths do not appear to call `calculateAndDistributeCommissions`, so HDFC bookings may not generate commission rows unless recalculated later.

### 12.7 Razorpay Flow

Razorpay remains in the codebase:

```text
src/app/api/order/route.ts
src/app/api/order/verify/route.ts
src/app/api/booking/confirmation/route.ts
src/app/booking/confirmation/page.jsx
```

The Razorpay verification route:

- verifies payment signature
- creates or updates booking
- creates or updates payment
- calculates commissions
- sends booking confirmation email

Razorpay should be considered legacy/fallback if HDFC is production standard.

### 12.8 Advance Payment

Advance payment logic:

- Client default advance percent is usually `0.15`.
- Server accepts client `advancePercent` only between 5% and 100%.
- `ADVANCE_PAYMENT_PERCENT` can override the client value server-side.
- `Payment.paymentType` stores `ADVANCE` or `FULL`.
- `Payment.remainingAmount` stores balance due.

Operational gap:

- Current HDFC return path handles advance payment status in part, but HDFC webhook path currently creates payments as `FULL` and `PAID` in the success create path. This needs a focused review if advance payments are used in production.

---

## 13. Email Notification Architecture

### 13.1 Mailer

Main file:

```text
src/lib/mailer.ts
```

The mailer uses Nodemailer SMTP.

Variables actually used by `mailer.ts`:

```text
SMTP_HOST
SMTP_PORT
SMTP_USER
SMTP_PASS
SMTP_FROM
```

Current behavior:

- `SMTP_PORT` defaults to `587`.
- `secure` is true only when port is `465`.
- `SMTP_SECURE` is not used by the current mailer.
- `SMTP_FROM_EMAIL` and `SMTP_FROM_NAME` are not used by the current mailer.
- `SMTP_FROM` falls back to `SMTP_USER`.

### 13.2 Booking Notification Functions

Main file:

```text
src/lib/bookingNotifications.ts
```

Booking functions:

```text
sendBookingConfirmedNotification
sendPaymentStatusNotification
sendBookingCancelledNotification
sendBookingRequestedNotification
sendCancellationRequestedNotification
```

Host and experience functions:

```text
sendHostApprovalNotification
sendHostRejectionNotification
sendExperienceApprovalNotification
sendExperienceRejectionNotification
sendHostApplicationNotificationToAdmin
```

### 13.3 Booking Confirmation Email

Called by:

```text
src/app/api/order/verify/route.ts
src/app/api/order/hdfc/return/route.ts
src/app/api/admin/bookings/[id]/route.ts
```

Not currently called by:

```text
src/app/api/order/hdfc/webhook/route.ts
```

This matters for production because HDFC webhooks can be the only reliable notification path if the customer closes the browser or return redirect fails.

### 13.4 Host Application Email

Host application admin notification is sent from:

```text
src/app/api/partners/hosts/route.ts
```

It sends to:

```text
ADMIN_NOTIFICATION_EMAILS
else ADMIN_EMAIL
else SUPPORT_EMAIL
```

### 13.5 Host Approval And Rejection Emails

Host approval/rejection notifications are sent from:

```text
src/app/api/admin/host-approvals/[id]/route.ts
```

On approval:

- partner status becomes `APPROVED`
- user role is changed to `HOST`
- approval email is sent

On rejection:

- partner status becomes `REJECTED`
- rejection email is sent

### 13.6 Experience Approval And Rejection Emails

Experience approval/rejection notification functions exist and are called by:

```text
src/app/api/experiences/[id]/route.ts
src/app/api/experiences/upload/route.ts
```

### 13.7 Email Issues Observed From Logs

Production logs shared during the troubleshooting showed:

- Host application admin email succeeded.
- Host approval email succeeded.
- HDFC booking payment succeeded.
- Booking confirmation email was attempted from the HDFC return route.
- A separate email failure showed Gmail SMTP connection timeout/rate limiting symptoms.

Practical production advice:

- Gmail SMTP can be fragile for production transactional email.
- Use a transactional provider such as SendGrid, Resend, Postmark, Mailgun, or Amazon SES for higher reliability.
- If staying with Gmail, use an app password, correct from identity, and expect rate limits.

---

## 14. Host Onboarding Flow

### 14.1 Customer Applies To Become Host

Route:

```text
POST /api/partners/hosts
```

Flow:

1. User submits business/profile details.
2. API validates `userId` and `businessName`.
3. API creates or updates `Partner`.
4. Partner status becomes `PENDING`.
5. User phone and bio are updated if supplied.
6. Admin notification email is sent.

If a previously rejected partner reapplies:

- Existing partner record is updated.
- Status resets to `PENDING`.
- Admin notification email is sent again.

### 14.2 Admin Reviews Host Application

Routes:

```text
GET /api/admin/host-approvals
PUT /api/admin/host-approvals/[id]
```

Admin can filter applications by approval status.

On approval:

- `Partner.approvalStatus = APPROVED`
- user's role is connected to `HOST`
- host approval email is sent

On rejection:

- `Partner.approvalStatus = REJECTED`
- rejection email is sent

---

## 15. Media Upload Architecture

### 15.1 Current Primary Storage

Primary storage implementation:

```text
src/lib/storage.ts
```

Storage provider:

```text
Google Cloud Storage
```

Folders:

```text
countries
locations
events
experiences
users
general
```

Authentication modes:

- `GCP_SERVICE_ACCOUNT_KEY` JSON string for Vercel/serverless.
- `GOOGLE_APPLICATION_CREDENTIALS` key file for local development.
- Application Default Credentials for Cloud Run/GCF.

### 15.2 Direct Browser Uploads

Route:

```text
POST /api/storage/signed-url
```

This route:

- requires authentication
- accepts up to 10 files
- returns V4 signed upload URLs valid for 15 minutes
- returns public GCS URLs to store in the database after upload

### 15.3 Legacy Cloudinary

Files still present:

```text
src/lib/cloudinary.ts
src/app/api/cloudinary/sign/route.ts
```

These are likely legacy or backward compatibility paths. Current admin upload comments and GCS utilities indicate GCS is the main implementation.

---

## 16. Commission Architecture

### 16.1 Main Code

```text
src/lib/commissionCalculation.ts
```

Function:

```text
calculateAndDistributeCommissions(bookingId, totalAmount, hostId)
```

### 16.2 Commission Chain

The code resolves:

```text
Booking -> Experience/Event -> Location -> Country
```

Then it identifies:

```text
Host
Location Partner from Location.locationHeadId
Country Head from Country.countryHeadId
Admin from first user with role.name == ADMIN
```

### 16.3 Actual Formula In Code

Current code treats `Host.commissionPercentage` as the host's retained share.

Example:

```text
totalAmount = 1000
host.commissionPercentage = 20
hostNet = 200
hostUplinePot = 800
```

The upline pot is then allocated to location partner, country head, and admin.

Location partner and country head percentages decide how much of their gross allocation moves upward.

### 16.4 Documentation Mismatch

Existing file:

```text
docs/commission-flow-architecture.md
```

That document currently describes `Host.commissionPercentage` as the portion that moves upward.

The code does the opposite: host percentage is host retained share, and the rest moves upward.

This mismatch should be resolved before changing commission percentages in production.

### 16.5 Invocation Points

Commission calculation is called by:

```text
src/app/api/order/verify/route.ts
src/app/api/admin/commissions/recalculate/route.ts
src/app/api/test-commissions/route.ts
```

Important gap:

- HDFC return/webhook routes do not currently call commission calculation.
- If production uses HDFC, HDFC-paid bookings may need manual/admin commission recalculation unless code is updated.

---

## 17. Operational Runbooks

### 17.1 Local Development Setup

Typical local steps:

```bash
npm install
npm run dev
```

Required local `.env` minimum:

```text
NETLIFY_DATABASE_URL_UNPOOLED
NEXTAUTH_SECRET
NEXTAUTH_URL=http://localhost:3000
NEXT_PUBLIC_APP_URL=http://localhost:3000
JWT_SECRET
```

Add SMTP, HDFC, GCS, and Google OAuth variables depending on what you want to test locally.

### 17.2 Prisma

Generate Prisma Client:

```bash
npx prisma generate
```

Validate schema:

```bash
npx prisma validate
```

Apply migrations carefully:

```bash
npx prisma migrate deploy
```

Warning:

```bash
npm run seed
```

The seed script deletes many tables before recreating demo data. Do not run it against production.

### 17.3 Production Deploy

Observed production deploy source:

```text
GitHub upstream/main -> Vercel -> mindsetmingle.com
```

Safe deploy checks:

- Confirm target branch is `main`.
- Confirm Vercel environment variables are Production-scoped.
- Confirm HDFC production base URL.
- Confirm SMTP production credentials.
- Confirm database URL points to production database.
- Confirm Prisma migrations have been applied.
- Confirm `/api/health` returns expected environment presence.

### 17.4 Email Debugging

Check these first:

- `SMTP_HOST`
- `SMTP_PORT`
- `SMTP_USER`
- `SMTP_PASS`
- `SMTP_FROM`
- `ADMIN_NOTIFICATION_EMAILS`
- `SUPPORT_EMAIL`
- `SUPPORT_PHONE`

Remember:

- `SMTP_FROM_EMAIL`, `SMTP_FROM_NAME`, and `SMTP_SECURE` are not used by current `src/lib/mailer.ts`.
- Gmail SMTP may timeout or rate-limit in production.
- Booking confirmation emails from HDFC depend on the return route today, not the webhook route.

### 17.5 HDFC Payment Debugging

Check these first:

- `PAYMENT_GATEWAY_PROVIDER=HDFC`
- `HDFC_API_KEY`
- `HDFC_MERCHANT_ID`
- `HDFC_RESELLER_ID`
- `HDFC_PAYMENT_PAGE_CLIENT_ID`
- `HDFC_BASE_URL=https://smartgateway.hdfc.bank.in`
- `HDFC_WEBHOOK_USERNAME`
- `HDFC_WEBHOOK_PASSWORD`
- `HDFC_RESPONSE_KEY`

Useful log markers:

```text
[HDFC] Creating session
[hdfc-return] order status resolved
[HDFC Webhook] Received event
[HDFC Webhook] Processed
[hdfc-return] Created booking from pending order
```

If logs show `hdfcuat`, production is using UAT/sandbox.

### 17.6 Booking Confirmation Debugging

For HDFC:

1. Confirm `/api/order` returns `gateway: HDFC`.
2. Confirm `PendingOrder` is created.
3. Confirm HDFC redirects to `/api/order/hdfc/return`.
4. Confirm return route fetches order status.
5. Confirm booking is created.
6. Confirm payment row is created.
7. Confirm `sendBookingConfirmedNotification` is called.
8. Confirm SMTP provider accepts the send.

If the user paid but no email arrives:

- Check if payment completed through webhook only.
- Check if return route ran.
- Check SMTP logs/timeouts.
- Check whether booking exists and payment status is `PAID`.

### 17.7 GCS Upload Debugging

Check:

- `GCP_PROJECT_ID`
- `GCS_BUCKET_NAME`
- `GCP_SERVICE_ACCOUNT_KEY` in Vercel
- bucket public access or signed URL access strategy
- `storage.googleapis.com` allowed in `next.config.js`

---

## 18. Known Risks And Recommended Fixes

### 18.1 High Priority

1. HDFC production URL must be verified.

Production logs previously showed HDFC UAT URL usage. Set `HDFC_BASE_URL=https://smartgateway.hdfc.bank.in` in Vercel Production and remove/avoid production `HDFC_SANDBOX_BASE_URL`.

2. HDFC webhook booking creation appears to use fields missing from Prisma schema.

The webhook creates booking data with `paymentOption`, `advancePercent`, `customerEmail`, and `customerPhone`, but these fields are not in the reviewed `Booking` model. Either add the fields through a migration or remove them from the create call and store them elsewhere.

3. HDFC webhook does not send booking confirmation email.

If only the webhook completes, the customer and host may not receive confirmation. Add idempotent confirmation sending to webhook success path.

4. HDFC bookings do not appear to generate commissions automatically.

Add commission calculation to HDFC success paths or run admin recalculation after HDFC bookings.

5. `hdfc.config.json` is tracked and appears to contain gateway configuration.

Do not store gateway secrets or response keys in committed files. Move values to environment variables and rotate any exposed credentials if this file has ever been pushed.

### 18.2 Medium Priority

1. Phone collection is not fully wired into payment payloads.

The UI requires and stores `User.phone`, but `BookingBtn` does not reliably add `customerPhone` to `bookingData`. HDFC may not receive the phone number.

2. Pending orders are not reserved capacity.

For paid event bookings, capacity is checked before payment, but `PendingOrder` does not reserve seats. Multiple customers can potentially start payment while seats are still available.

3. `PendingOrder` expiry has no visible cleanup job.

Add a cleanup task or delete expired pending orders on new order creation.

4. SMTP provider reliability.

Gmail SMTP is not ideal for production transactional emails. Consider SendGrid, Resend, Postmark, Mailgun, or SES.

5. Commission documentation mismatch.

Update `docs/commission-flow-architecture.md` to match the code or change the code to match the intended business formula.

6. Two Next config files exist.

`next.config.js` and `next.config.mjs` both exist. Confirm which one Next is using and remove/archive the stale one.

### 18.3 Lower Priority

1. Several API routes instantiate `new PrismaClient()` directly and call `$disconnect()`.

Prefer the shared singleton from `src/lib/prisma.ts` consistently for serverless stability.

2. Cloudinary code names remain while GCS is primary.

Clean up naming once old images/flows are fully migrated.

3. `SUPER_ADMIN` is used in code but not seeded or included in the Prisma `UserRole` enum.

Confirm whether production has a `SUPER_ADMIN` role row and whether this is intentional.

4. `cloudbuild.yaml` appears stale for current Vercel/HDFC production.

Keep it only if Google Cloud Run deployment is still a supported path, otherwise mark it legacy.

---

## 19. Production Service Inventory

### 19.1 Vercel

Used for:

- production hosting
- build/deploy
- environment variables
- runtime logs
- domain routing for `mindsetmingle.com`

### 19.2 GitHub

Used for:

- source control
- production branch source
- development branch flow

Production repo:

```text
mindsetmingle/mindset-mingle
```

### 19.3 PostgreSQL

Used for:

- users/auth sessions
- content
- bookings/payments
- commissions
- media metadata
- host applications

Variable:

```text
NETLIFY_DATABASE_URL_UNPOOLED
```

### 19.4 HDFC SmartGateway

Used for:

- payment sessions
- gateway redirects
- return callback
- webhook callback
- order status lookup

### 19.5 SMTP Provider

Used for:

- email verification
- password reset
- booking notifications
- cancellation notifications
- host application notifications
- host approval/rejection notifications
- experience approval/rejection notifications

Current code uses SMTP through Nodemailer.

### 19.6 Google Cloud Storage

Used for:

- country images
- location images
- event images
- experience images
- user profile uploads

### 19.7 Google OAuth

Used for:

- Google sign-in through NextAuth

---

## 20. Environment Variable Reference

### 20.1 App And Auth

```text
NEXT_PUBLIC_APP_URL       Public app URL used in emails and payment return links.
NEXT_PUBLIC_BASE_URL      Used by country page fetch fallback.
NEXTAUTH_URL              NextAuth canonical URL.
NEXTAUTH_SECRET           NextAuth signing/encryption secret.
NEXTAUTH_DEBUG            Enables NextAuth debug in development.
JWT_SECRET                Custom email/password auth JWT secret.
GOOGLE_CLIENT_ID          Google OAuth client id.
GOOGLE_CLIENT_SECRET      Google OAuth client secret.
```

### 20.2 Database

```text
NETLIFY_DATABASE_URL_UNPOOLED PostgreSQL connection string used by Prisma.
```

### 20.3 Email

```text
SMTP_HOST                 SMTP host.
SMTP_PORT                 SMTP port. Defaults to 587.
SMTP_USER                 SMTP username.
SMTP_PASS                 SMTP password.
SMTP_FROM                 From address used by current mailer.
SMTP_FROM_EMAIL           Mentioned in docs/deploy files but not used by mailer.
SMTP_FROM_NAME            Mentioned in docs/deploy files but not used by mailer.
SMTP_SECURE               Mentioned in docs/deploy files but not used by mailer.
ADMIN_NOTIFICATION_EMAILS Comma-separated admin recipients for host applications.
ADMIN_EMAIL               Fallback admin email.
SUPPORT_EMAIL             Support email used in templates and fallback admin recipient.
SUPPORT_PHONE             Support phone used in templates.
```

### 20.4 Payments

```text
PAYMENT_GATEWAY_PROVIDER      HDFC or RAZORPAY. Defaults to RAZORPAY.
ADVANCE_PAYMENT_PERCENT       Optional server override for advance payment percent.
RAZORPAY_KEY_ID               Legacy/fallback Razorpay key id.
RAZORPAY_KEY_SECRET           Legacy/fallback Razorpay secret.
HDFC_API_KEY                  HDFC Basic Auth API key.
HDFC_MERCHANT_ID              HDFC merchant id.
HDFC_RESELLER_ID              HDFC reseller id. Defaults to hdfc_reseller.
HDFC_PAYMENT_PAGE_CLIENT_ID   HDFC payment page client id. Defaults to hdfcmaster.
HDFC_BASE_URL                 HDFC API base URL. Must be production URL in prod.
HDFC_SANDBOX_BASE_URL         Optional sandbox override.
HDFC_WEBHOOK_USERNAME         Webhook Basic Auth username.
HDFC_WEBHOOK_PASSWORD         Webhook Basic Auth password.
HDFC_RESPONSE_KEY             HDFC response signature verification key.
RESPONSE_KEY                  Fallback response key name.
HDFC_RETURN_DEBUG             Enables verbose return route logging.
HDFC_WEBHOOK_DEBUG            Enables verbose webhook logging.
```

### 20.5 Storage

```text
GCP_PROJECT_ID                Google Cloud project id.
GCS_BUCKET_NAME               GCS bucket name.
GCP_SERVICE_ACCOUNT_KEY       JSON service account string for Vercel/serverless.
GOOGLE_APPLICATION_CREDENTIALS Local service account file path.
CLOUDINARY_*                  Legacy Cloudinary variables.
```

---

## 21. Suggested Next Engineering Steps

1. Fix HDFC production configuration first.

Set and verify `PAYMENT_GATEWAY_PROVIDER=HDFC` and production `HDFC_BASE_URL`.

2. Fix HDFC webhook success path.

Make webhook create schema-valid bookings, send confirmation emails, calculate commissions, and be idempotent.

3. Wire phone through the full booking/payment path.

After collecting `User.phone`, add it to `bookingData.customerPhone`, pass it to HDFC, and decide whether booking-level phone should be stored in the database.

4. Move off Gmail SMTP for production.

SendGrid is acceptable, but for transactional reliability also compare Resend, Postmark, Mailgun, and Amazon SES. The code change is small if staying with SMTP, larger but cleaner if moving to provider APIs.

5. Clean up secrets and stale deployment files.

Remove committed gateway config values, rotate exposed keys, and mark Cloud Build files as legacy if Vercel is the only production path.

6. Update commission documentation and HDFC commission invocation.

Business should decide whether host percentage means retained host share or upline share, then code and docs should match.

---

## 22. Quick Source Map

Use this map when investigating issues:

```text
Authentication issue:
  src/lib/auth.ts
  src/lib/apiAuth.ts
  src/app/api/auth/*

Booking button issue:
  src/components/BookingBtn.jsx
  src/components/PhoneNumberModal.jsx

HDFC payment issue:
  src/lib/paymentGateway.ts
  src/app/api/order/route.ts
  src/app/api/order/hdfc/return/route.ts
  src/app/api/order/hdfc/webhook/route.ts
  src/app/api/bookings/[id]/payment-status/route.ts

Razorpay issue:
  src/app/api/order/route.ts
  src/app/api/order/verify/route.ts
  src/app/api/booking/confirmation/route.ts

Email issue:
  src/lib/mailer.ts
  src/lib/bookingNotifications.ts

Host application issue:
  src/app/api/partners/hosts/route.ts
  src/app/api/admin/host-approvals/route.ts
  src/app/api/admin/host-approvals/[id]/route.ts

Experience/event admin issue:
  src/app/admin/experiences/page.tsx
  src/app/admin/events/page.tsx
  src/app/api/experiences/*
  src/app/api/events/*

Upload issue:
  src/lib/storage.ts
  src/app/api/storage/signed-url/route.ts
  src/app/api/*/upload/route.ts

Commission issue:
  src/lib/commissionCalculation.ts
  src/app/api/admin/commissions/*

Database issue:
  prisma/schema.prisma
  prisma/migrations/*
  src/lib/prisma.ts
```

---

## 23. Final Notes

The application has the major building blocks of a production marketplace: catalog, user roles, host approval, media management, payment handling, bookings, emails, and commissions.

The areas needing the most care are the newer HDFC flow and notification reliability. HDFC payment success currently depends heavily on the return route for confirmation email, while webhooks should be treated as the durable source of truth. Aligning the webhook with booking creation, email notifications, commissions, phone storage, and Prisma schema will make production much safer.

The second major cleanup area is operational hygiene: remove committed gateway config, verify Vercel Production env scoping, migrate SMTP to a transactional provider, and clarify which deployment files are current versus legacy.
