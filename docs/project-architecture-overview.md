# Mindset Mingle Project Architecture Overview

## 1. Project Summary

Mindset Mingle is a marketplace-style travel and experience platform built with Next.js. It supports:

- public browsing of experiences and events
- customer booking and payment flows
- host onboarding and approval
- admin operations for users, events, experiences, bookings, payments, commissions, and location hierarchy
- email notifications
- Google OAuth login plus custom auth flows

The codebase is primarily a single Next.js application with server-rendered pages, API routes, Prisma ORM, and a PostgreSQL database.

## 2. High-Level Architecture

At a high level, the system is composed of:

- Frontend: Next.js App Router pages and React components
- Backend API: Next.js route handlers under `src/app/api`
- Database layer: Prisma + PostgreSQL
- Authentication: NextAuth for Google OAuth, plus legacy JWT/cookie-based auth in some admin/custom flows
- Payments: HDFC SmartGateway and older Razorpay support
- Email: Nodemailer SMTP transport
- Media storage: Google Cloud Storage, with some older Cloudinary-related naming remaining in code
- Deployment: currently active production on Vercel, with older Cloud Run / Cloud Build artifacts still present in the repo

## 3. Repository Structure

Top-level directories and their roles:

- `src/app`
  - App Router pages, layouts, and API route handlers
- `src/components`
  - reusable UI components such as booking buttons, navigation, modals, cards, and toasts
- `src/lib`
  - shared services and domain logic such as auth, Prisma, payments, storage, mailer, booking notifications, and commission logic
- `src/hooks`
  - frontend state and auth hooks
- `src/types`
  - shared TypeScript type augmentation, especially NextAuth session typing
- `prisma`
  - schema, migrations, and seed logic
- `public`
  - static assets
- `docs`
  - internal documentation
- `scripts`
  - one-off migration and maintenance scripts

## 4. Runtime Stack

Core runtime dependencies from `package.json`:

- `next` `^14.2.30`
- `react` `^18.3.1`
- `next-auth` `^4.24.11`
- `@prisma/client` `^6.16.2`
- `nodemailer` `^7.0.7`
- `razorpay` `^2.9.6`
- `@google-cloud/storage` `^7.19.0`
- `zod` for input validation
- `framer-motion` for motion and interaction
- `react-hook-form` for form handling
- `zustand` for client state where needed
- `radix-ui` primitives for dialogs, dropdowns, labels, selects, and toasts

Styling and build tooling:

- Tailwind CSS
- PostCSS
- ESLint
- TypeScript

## 5. Frontend Architecture

The frontend is implemented in the Next.js App Router model.

Notable page domains:

- public marketing and discovery pages:
  - home
  - about
  - contact
  - explore
  - events
  - experiences
- detail pages:
  - `src/app/event/[id]`
  - `src/app/experiences/[id]`
- auth pages:
  - login
  - signup
  - forgot password
  - reset password
  - verify email
- account pages:
  - bookings
  - profile
- admin pages:
  - dashboard
  - users
  - bookings
  - payments
  - events
  - experiences
  - commissions
  - analytics
  - host approvals
  - countries / sublocations / packages
- partner page:
  - host application and re-application flow

Important frontend patterns:

- booking actions are wrapped in `src/components/BookingBtn.jsx`
- success/cancel payment result handling for HDFC is done by reading URL params on return
- public pages use a mix of static and dynamic rendering depending on route and data

## 6. Backend API Architecture

The backend lives in Next.js route handlers under `src/app/api`.

Major API domains:

- `account`
  - account/profile and profile upload logic
- `admin`
  - operational and back-office APIs
- `auth`
  - custom auth endpoints plus NextAuth callback/session endpoints
- `booking` and `bookings`
  - booking retrieval, cancellation, confirmation-related support, and remaining-payment flows
- `countries`, `locations`, `countries-with-locations`
  - geo hierarchy and upload endpoints
- `events`
  - event listing, detail, and admin mutation flows
- `experiences`
  - experience listing, detail, creation, upload, and admin mutation flows
- `order`
  - payment order creation and verification
- `partners`
  - host application submission
- `users`
  - user-facing operations
- `commissions`
  - commission logic endpoints
- `health`
  - health checks

The application is monolithic from an API perspective: pages and API handlers run inside the same Next.js app.

## 7. Authentication and Authorization

### 7.1 NextAuth

Primary OAuth auth is configured in [src/lib/auth.ts](/d:/side-pani/mindset-mingle-upstream-main/src/lib/auth.ts).

Key details:

- Google OAuth provider via NextAuth
- Prisma adapter for user/session persistence
- session strategy is `database`
- new OAuth users are assigned the `CUSTOMER` role
- session is enriched with:
  - `user.id`
  - `user.role`
  - `user.firstName`
  - `user.lastName`
  - `user.approvalStatus`
  - location hierarchy fields for country head / sublocation partner roles

### 7.2 Legacy / custom auth

There is also JWT/cookie-based logic in parts of the codebase, especially admin and custom login flows. This means the system has mixed auth approaches:

- NextAuth session-based auth
- custom auth-token cookie / JWT parsing in some routes

This is an important architectural detail because some route protection and role checks do not rely purely on NextAuth.

### 7.3 Middleware

[src/middleware.ts](/d:/side-pani/mindset-mingle-upstream-main/src/middleware.ts) is currently minimal and effectively allows requests through. Route protection is mostly enforced inside pages and API handlers rather than centrally in middleware.

## 8. Database and Data Model

Prisma is configured in [src/lib/prisma.ts](/d:/side-pani/mindset-mingle-upstream-main/src/lib/prisma.ts) and [prisma/schema.prisma](/d:/side-pani/mindset-mingle-upstream-main/prisma/schema.prisma).

### 8.1 Database provider

- Prisma datasource provider: PostgreSQL
- Environment variable: `NETLIFY_DATABASE_URL_UNPOOLED`

### 8.2 Core models

Key business entities:

- `User`
  - roles, profile data, phone, address, bio, location access, OAuth/session relations
- `Role`
  - role definitions such as `ADMIN`, `COUNTRY_HEAD`, `SUBLOCATION_PARTNER`, `HOST`, `CUSTOMER`
- `Country`
  - top-level geographic hierarchy
- `Location`
  - child of country, may have a location head
- `Partner`
  - host application / approval entity linked 1:1 to `User`
- `Experience`
  - bookable experience
- `ExperiencePackage`
  - package variants for experiences
- `Event`
  - event-based booking unit
- `Booking`
  - customer booking record
- `Payment`
  - one-to-one with booking, stores payment state and gateway references
- `Commission`
  - commission ledger entries
- `Affiliate` and `AffiliateTracking`
  - affiliate tracking
- `Media`
  - images/videos tied to country, location, event, or experience
- `Review`
  - reviews for events/experiences
- `SavedExperience` and `SavedEvent`
  - customer wishlisting
- `PasswordResetToken`
  - password reset flow
- `Account`, `Session`, `VerificationToken`
  - NextAuth support tables

### 8.3 Schema observations

- `User.phone` exists and is persisted
- `Booking` does not currently have its own phone field
- payment gateway fields still use some Razorpay-oriented names like `razorpayOrderId` and `razorpayPaymentId`, even for HDFC

## 9. Media and File Handling

Media storage is currently implemented through Google Cloud Storage in [src/lib/storage.ts](/d:/side-pani/mindset-mingle-upstream-main/src/lib/storage.ts).

Capabilities:

- upload file objects to GCS
- upload raw buffers
- delete files
- generate public URLs

Credential modes supported by the code:

- `GCP_SERVICE_ACCOUNT_KEY` JSON in env
- `GOOGLE_APPLICATION_CREDENTIALS` local file
- Application Default Credentials for GCP-hosted environments

Even though there are names like `uploadToCloudinary` retained for compatibility, the actual implementation points to GCS.

## 10. Payment Architecture

Payment logic is centralized in [src/lib/paymentGateway.ts](/d:/side-pani/mindset-mingle-upstream-main/src/lib/paymentGateway.ts) and the `/api/order` endpoints.

### 10.1 Supported gateways

- Razorpay
- HDFC SmartGateway

### 10.2 Current selection logic

The active gateway is controlled by:

- explicit override, if passed
- otherwise `PAYMENT_GATEWAY_PROVIDER`

If unset, the code defaults to `RAZORPAY`, but current production behavior indicates HDFC is in use.

### 10.3 HDFC flow

Key HDFC pieces:

- order/session creation in `/api/order`
- customer ID generation from user ID, email, and phone if supplied
- return callback in `/api/order/hdfc/return`
- webhook callback in `/api/order/hdfc/webhook`
- order status fetch via HDFC REST API

### 10.4 Production note on HDFC base URL

The code supports:

- sandbox: `https://smartgateway.hdfcuat.bank.in`
- production: `https://smartgateway.hdfc.bank.in`

Based on inspected production logs, the live deployment was using the HDFC UAT URL at the time of analysis. That should be treated as a configuration finding and verified immediately.

## 11. Booking Architecture

Booking creation is tightly coupled to payment flow.

Typical flow:

1. customer chooses event/experience/package, date, participants
2. frontend calls `/api/order`
3. backend validates amount and creates a pending booking if possible
4. backend creates payment intent/session for HDFC or Razorpay
5. customer completes payment externally
6. HDFC return handler resolves final status and confirms booking
7. booking confirmation page/API reads final booking state
8. notification logic attempts to send booking confirmation email

Important caveat found during analysis:

- booking phone is not currently persisted as booking-level data
- the current event/experience pages do not pass `customerPhone` into `BookingBtn` in this branch
- HDFC confirmation email is attempted in the return flow

## 12. Notification Architecture

Email sending is done through [src/lib/mailer.ts](/d:/side-pani/mindset-mingle-upstream-main/src/lib/mailer.ts) using Nodemailer and SMTP.

Notification domain logic lives mostly in:

- `src/lib/bookingNotifications.ts`

Current categories of notifications in the codebase include:

- booking confirmation
- payment status updates
- booking cancellation
- cancellation request notifications
- host application notifications in some branches
- host approval / rejection notifications in some branches
- auth-related emails:
  - registration verification
  - forgot password
  - password reset
  - resend verification

### 12.1 Mailer behavior

Current mailer envs actually used by the code:

- `SMTP_HOST`
- `SMTP_PORT`
- `SMTP_USER`
- `SMTP_PASS`
- `SMTP_FROM`

Important mismatch:

- some deployment docs mention `SMTP_FROM_EMAIL`, `SMTP_FROM_NAME`, `SMTP_SECURE`
- but the current main-branch mailer does not use those variables directly

### 12.2 Observed production behavior

From reviewed production logs:

- host application and host approval emails were sent successfully
- HDFC booking confirmation email was definitely attempted
- at least one email path failed with a Gmail connection timeout / rate limiting issue

This suggests production email is partially working but operationally fragile on Gmail SMTP.

## 13. Commission Architecture

Commission logic is documented further in [docs/commission-flow-architecture.md](/d:/side-pani/mindset-mingle-upstream-main/docs/commission-flow-architecture.md).

Summary:

- commission is geo-hierarchy-based, not creator-chain-based
- hierarchy:
  - Host -> Location Partner -> Country Head -> Admin
- commission calculations are triggered after booking confirmation
- ledger rows are stored in `Commission`

## 14. Tools and Services in Use

### 14.1 Frameworks and libraries

- Next.js 14 App Router
- React 18
- TypeScript
- Tailwind CSS
- Prisma ORM
- NextAuth
- Zod
- Framer Motion
- React Hook Form
- Zustand
- Radix UI

### 14.2 External service integrations

- PostgreSQL database
- Google OAuth
- HDFC SmartGateway
- Razorpay
- SMTP email provider via Nodemailer
- Google Cloud Storage

### 14.3 Operational platforms found in the repo/history

- Vercel
- Google Cloud Build
- Google Cloud Run

## 15. Production Setup

### 15.1 Current observed production

Based on the production logs reviewed during this analysis:

- production site is served from `www.mindsetmingle.com`
- active branch in production logs: `main`
- active deployment platform observed: Vercel
- production runtime logs are coming from Vercel serverless/functions

### 15.2 Legacy or alternate deployment artifacts still in repo

The repository also contains:

- `DEPLOYMENT.md` with Vercel-focused guidance
- `cloudbuild.yaml` for Google Cloud Build and Cloud Run deployment
- `dockerfile` for containerized deployment

This means the repo reflects more than one deployment strategy over time:

- current active production appears to be Vercel
- older or alternate deployment path exists for GCP Cloud Run

### 15.3 Docker / Cloud Run path

The Docker build:

- installs dependencies
- generates Prisma client
- builds Next.js standalone output
- copies `.next/standalone` into the runner image

The Cloud Build pipeline:

- builds Docker image
- pushes to GCR
- deploys to Cloud Run
- injects secrets through Secret Manager

### 15.4 Vercel path

The Vercel deployment is not configured by a `vercel.json` file in this checkout. It appears to rely on:

- framework auto-detection
- environment variables set in the Vercel project dashboard
- default Next.js runtime behavior

### 15.5 Current production configuration findings

From repository inspection and runtime log review:

- SMTP envs exist in production and at least some mail sends succeed
- HDFC is active in production
- the HDFC base URL used at the time of observed logs was the sandbox/UAT endpoint
- host approval and host application admin notification logic is present in production logs
- booking confirmation flow confirms bookings successfully
- booking confirmation email reliability appears weaker than host notification reliability

## 16. Environment Variables

Important env families used by the system:

### 16.1 Database

- `NETLIFY_DATABASE_URL_UNPOOLED`

### 16.2 Auth

- `NEXTAUTH_SECRET`
- `NEXTAUTH_URL`
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `JWT_SECRET`

### 16.3 App URLs

- `NEXT_PUBLIC_APP_URL`

### 16.4 Email

- `SMTP_HOST`
- `SMTP_PORT`
- `SMTP_USER`
- `SMTP_PASS`
- `SMTP_FROM`
- optional/supporting values used elsewhere in docs or branches:
  - `SMTP_FROM_EMAIL`
  - `SMTP_FROM_NAME`
  - `SMTP_SECURE`
  - `SUPPORT_EMAIL`
  - `SUPPORT_PHONE`
  - `ADMIN_NOTIFICATION_EMAILS`

### 16.5 Payments

- `PAYMENT_GATEWAY_PROVIDER`
- `RAZORPAY_KEY_ID`
- `RAZORPAY_KEY_SECRET`
- `HDFC_API_KEY`
- `HDFC_MERCHANT_ID`
- `HDFC_RESELLER_ID`
- `HDFC_PAYMENT_PAGE_CLIENT_ID`
- `HDFC_BASE_URL`
- `HDFC_SANDBOX_BASE_URL`
- `HDFC_WEBHOOK_USERNAME`
- `HDFC_WEBHOOK_PASSWORD`
- `HDFC_RESPONSE_KEY`
- `HDFC_RETURN_DEBUG`
- `HDFC_WEBHOOK_DEBUG`

### 16.6 Storage

- `GCP_PROJECT_ID`
- `GCS_BUCKET_NAME`
- `GCP_SERVICE_ACCOUNT_KEY`
- `GOOGLE_APPLICATION_CREDENTIALS`

## 17. Known Architectural Gaps and Risks

Notable findings from the code and production review:

- mixed auth model:
  - NextAuth plus legacy JWT/cookie auth
- route protection is decentralized rather than strongly enforced by middleware
- booking phone is not persisted at booking level
- payment-related field names still reference Razorpay even for HDFC
- current main-branch mailer ignores some env names mentioned in deployment docs
- production email reliability appears vulnerable to Gmail SMTP rate limiting / timeouts
- production logs indicated HDFC UAT URL usage, which is a high-priority configuration check

## 18. Recommended Documentation Follow-Ups

To make this architecture documentation even stronger over time, add companion docs for:

- API endpoint catalog by domain
- role/permission matrix
- booking lifecycle sequence diagram
- notification matrix:
  - event
  - trigger
  - recipient
  - email / WhatsApp support
- environment variable source-of-truth
- deployment runbook for Vercel production

## 19. Source References

This document is based on the current repository and runtime evidence, especially:

- [package.json](/d:/side-pani/mindset-mingle-upstream-main/package.json)
- [prisma/schema.prisma](/d:/side-pani/mindset-mingle-upstream-main/prisma/schema.prisma)
- [src/lib/prisma.ts](/d:/side-pani/mindset-mingle-upstream-main/src/lib/prisma.ts)
- [src/lib/auth.ts](/d:/side-pani/mindset-mingle-upstream-main/src/lib/auth.ts)
- [src/lib/paymentGateway.ts](/d:/side-pani/mindset-mingle-upstream-main/src/lib/paymentGateway.ts)
- [src/lib/mailer.ts](/d:/side-pani/mindset-mingle-upstream-main/src/lib/mailer.ts)
- [src/lib/storage.ts](/d:/side-pani/mindset-mingle-upstream-main/src/lib/storage.ts)
- [src/middleware.ts](/d:/side-pani/mindset-mingle-upstream-main/src/middleware.ts)
- [DEPLOYMENT.md](/d:/side-pani/mindset-mingle-upstream-main/DEPLOYMENT.md)
- [cloudbuild.yaml](/d:/side-pani/mindset-mingle-upstream-main/cloudbuild.yaml)
- [dockerfile](/d:/side-pani/mindset-mingle-upstream-main/dockerfile)
- [docs/commission-flow-architecture.md](/d:/side-pani/mindset-mingle-upstream-main/docs/commission-flow-architecture.md)
