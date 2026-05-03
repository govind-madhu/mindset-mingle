import os
import zipfile
from datetime import datetime
from xml.sax.saxutils import escape


BASE_DIR = r"d:\side-pani\mindsetmingle\docs"
OUT_PATH = os.path.join(BASE_DIR, "mindset-mingle-full-codebase-audit.xlsx")


SHEETS = {
    "Master Priority": {
        "headers": [
            "Priority",
            "Severity",
            "Stream",
            "Issue",
            "Why It Matters",
            "What Needs To Be Done",
            "Suggested Owner",
            "Primary References",
            "Status",
        ],
        "rows": [
            [
                "1",
                "Critical",
                "Security",
                "Protect public mutation endpoints",
                "Several create/update/delete APIs for countries, locations, experiences, events, packages, uploads, and host flows do not have reliable server-side auth checks",
                "Add server-side auth and role enforcement to every mutating route before release",
                "Backend",
                "src/app/api/countries/route.ts; src/app/api/locations/route.ts; src/app/api/experiences/route.ts; src/app/api/events/route.ts; src/app/api/admin/packages/route.ts",
                "Open",
            ],
            [
                "2",
                "Critical",
                "Auth",
                "Unify session and role state",
                "NextAuth, custom JWT, user cookie, and localStorage all influence UI access differently",
                "Choose one source of truth for auth/session and remove duplicate client-side fallbacks",
                "Fullstack",
                "src/components/Navigation.tsx; src/hooks/useAuthSync.ts; src/components/withAuth.tsx; src/app/api/auth/login/route.ts",
                "Open",
            ],
            [
                "3",
                "Critical",
                "Host Workflow",
                "Fix approved host refresh behavior",
                "Approved hosts can lose dashboard visibility after refresh because role and approval state drift",
                "Refresh role/status after approval and gate access from server-trusted data",
                "Fullstack",
                "src/app/api/admin/host-approvals/[id]/route.ts; src/components/Navigation.tsx",
                "Open",
            ],
            [
                "4",
                "Critical",
                "Build/Release",
                "Remove build-blocking test route and stabilize Prisma env config",
                "Production build currently fails on page data collection for a test route and on missing datasource config conventions",
                "Remove or guard debug/test routes and normalize Prisma datasource env handling",
                "Backend",
                "src/app/api/test-commissions/route.ts; src/lib/prisma.ts; prisma/schema.prisma",
                "Open",
            ],
            [
                "5",
                "High",
                "Permissions",
                "Correct host/admin access matrix",
                "Hosts currently inherit surfaces like Packages that may not match business rules",
                "Define a role matrix and implement it centrally across nav, page wrappers, and APIs",
                "Fullstack",
                "src/app/admin/layout.tsx; src/components/withAuth.tsx; src/components/Navigation.tsx",
                "Open",
            ],
            [
                "6",
                "High",
                "Media",
                "Harden upload reliability and error reporting",
                "Image uploads can partially fail while the UI appears successful",
                "Add count/size limits, aggregate errors, retries where appropriate, and explicit user-facing feedback",
                "Fullstack",
                "src/app/admin/experiences/page.tsx; src/app/api/experiences/upload/route.ts; src/app/api/events/upload/route.ts",
                "Open",
            ],
            [
                "7",
                "High",
                "Notifications",
                "Complete host approval email flow",
                "Submission, approval, and rejection currently lack full operational notifications",
                "Send transactional emails on host submission received, approved, and rejected",
                "Backend",
                "src/app/api/partners/hosts/route.ts; src/app/api/admin/host-approvals/[id]/route.ts; src/lib/mailer.ts",
                "Open",
            ],
            [
                "8",
                "High",
                "UI/Conversion",
                "Promote Become a Host CTA",
                "Logged-in desktop users find Become a Host inside a dropdown instead of as a first-class action",
                "Move Become a Host to a dedicated visible CTA in logged-in states",
                "Frontend",
                "src/components/Navigation.tsx",
                "Open",
            ],
            [
                "9",
                "High",
                "Trust/Content",
                "Remove fabricated ratings and dummy review signals",
                "Hardcoded ratings and placeholder review values reduce trust",
                "Hide ratings unless backed by real review data",
                "Frontend",
                "src/app/experiences/[id]/page.jsx; src/app/explore/page.tsx; src/data/countries.ts",
                "Open",
            ],
            [
                "10",
                "High",
                "Mobile UX",
                "Redesign host/admin bookings for mobile",
                "The bookings interface is dense and table-first, causing cramped mobile usage",
                "Create a mobile card-based layout for bookings and actions",
                "Frontend",
                "src/app/admin/bookings/page.tsx",
                "Open",
            ],
            [
                "11",
                "Medium",
                "Onboarding",
                "Consolidate duplicate auth flows",
                "There are multiple signup/register experiences with different UX and outcomes",
                "Keep a single registration path and retire legacy routes",
                "Frontend",
                "src/app/auth/signup/page.tsx; src/app/auth/register/page.tsx; src/app/auth/LoginClient.tsx",
                "Open",
            ],
            [
                "12",
                "Medium",
                "Architecture",
                "Centralize brand strings and app labels",
                "App names, labels, dates, and footer strings are repeated across pages",
                "Move brand/config strings into constants and use them everywhere",
                "Frontend",
                "src/app/layout.tsx; src/app/admin/layout.tsx; src/components/Footer.tsx; src/app/auth/*",
                "Open",
            ],
            [
                "13",
                "Medium",
                "Quality",
                "Clean encoding glitches and stale placeholder copy",
                "Older auth/admin/public pages still contain broken characters and template-like content",
                "Run a global text/copy pass and fix encoding issues",
                "Frontend",
                "src/app/auth/*; src/app/admin/bookings/page.tsx; legacy public pages",
                "Open",
            ],
            [
                "14",
                "Medium",
                "Performance",
                "Reduce raw image usage and unstable hook patterns",
                "Build passes with many warnings for img usage and useEffect dependency drift",
                "Replace high-impact img usage with next/image and address unstable hook dependencies",
                "Frontend",
                "Lint output across src/app and src/components",
                "Open",
            ],
            [
                "15",
                "Medium",
                "Operations",
                "Add tests and CI health checks",
                "There is no visible automated test pipeline or dedicated test script",
                "Add API, auth, payment, and critical flow tests plus CI checks for lint/type/build",
                "Fullstack",
                "package.json",
                "Open",
            ],
        ],
    },
    "UI Review": {
        "headers": [
            "ID",
            "Severity",
            "Area",
            "Screen/Module",
            "Issue",
            "Current Behavior",
            "Impact",
            "What Needs To Be Done",
            "Code Reference",
            "Status",
        ],
        "rows": [
            [
                "UI-001",
                "High",
                "Homepage",
                "src/app/page.tsx",
                "Homepage footer is disabled",
                "The shared footer component is commented out on the main homepage route",
                "Reduces navigation completeness and consistency with other pages",
                "Restore footer or intentionally redesign the homepage footer treatment",
                "src/app/page.tsx",
                "Open",
            ],
            [
                "UI-002",
                "Medium",
                "Homepage",
                "src/app/page.tsx",
                "Homepage route still contains unused imports and split ownership",
                "The page imports old home/landing/card components that are not used",
                "Signals code drift and makes homepage maintenance harder",
                "Remove dead imports and simplify homepage composition",
                "src/app/page.tsx",
                "Open",
            ],
            [
                "UI-003",
                "High",
                "Homepage Hero",
                "src/components/LandingPage.jsx",
                "Hero carousel rotates every second with no pause or reduced-motion behavior",
                "Auto-rotation is aggressive and animation-heavy",
                "Distracting UX and accessibility/performance concerns",
                "Slow down rotation, add pause/reduced-motion support, and reduce unnecessary re-renders",
                "src/components/LandingPage.jsx",
                "Open",
            ],
            [
                "UI-004",
                "Medium",
                "Homepage Hero",
                "src/components/LandingPage.jsx",
                "Hero uses raw img tags and invalid inline CSS",
                "There is raw image usage and invalid style values like fontWeight 500px",
                "Avoidable performance debt and rendering inconsistency",
                "Replace high-impact images with next/image and clean invalid style values",
                "src/components/LandingPage.jsx",
                "Open",
            ],
            [
                "UI-005",
                "High",
                "Discovery",
                "src/app/explore/page.tsx",
                "Explore page mixes real data with fake ratings and reviews",
                "Events get default ratings and review counts even when not backed by data",
                "Trust damage and misleading discovery UI",
                "Hide rating/review chips unless real review data exists",
                "src/app/explore/page.tsx",
                "Open",
            ],
            [
                "UI-006",
                "Medium",
                "Discovery",
                "src/app/explore/page.tsx",
                "Explore filters feel cosmetic",
                "Search and filter controls are visually present but do not provide a strong, credible filtering experience",
                "Weak marketplace usability",
                "Connect search/filter controls to real query behavior and improve empty states",
                "src/app/explore/page.tsx",
                "Open",
            ],
            [
                "UI-007",
                "High",
                "Events",
                "src/app/events/page.tsx",
                "Events page relies on horizontal scrolling cards as the main browsing model",
                "The page prioritizes horizontal scroll with arrows and limited filtering",
                "Poor discoverability and weaker mobile browsing",
                "Add search/date/location filters and support a stronger responsive grid/list model",
                "src/app/events/page.tsx",
                "Open",
            ],
            [
                "UI-008",
                "High",
                "Experience Details",
                "src/app/experiences/[id]/page.jsx",
                "Experience details show a hardcoded rating value",
                "The UI displays 4.8 with dynamic review count",
                "Looks fabricated and inconsistent with real data",
                "Calculate rating from reviews or hide the rating block until real data exists",
                "src/app/experiences/[id]/page.jsx",
                "Open",
            ],
            [
                "UI-009",
                "Medium",
                "Auth",
                "src/app/auth/LoginClient.tsx; src/app/auth/signup/page.tsx",
                "Auth pages still contain encoding glitches and outdated copyright text",
                "Broken characters like garbled emoji/bullets still appear in login/signup and old footers still say 2024",
                "Lowers product polish and credibility",
                "Clean encoding and standardize auth layout/footer copy",
                "src/app/auth/LoginClient.tsx; src/app/auth/signup/page.tsx",
                "Open",
            ],
            [
                "UI-010",
                "High",
                "Auth",
                "src/app/auth/register/page.tsx; src/app/auth/signup/page.tsx",
                "There are duplicate registration screens with different UX and post-submit behavior",
                "Users can reach two different sign-up experiences in the same app",
                "Inconsistent onboarding and maintenance overhead",
                "Keep one registration flow and retire the legacy route",
                "src/app/auth/register/page.tsx; src/app/auth/signup/page.tsx",
                "Open",
            ],
            [
                "UI-011",
                "High",
                "Customer Area",
                "src/app/dashboard/page.tsx",
                "Legacy dashboard page uses fake data and obsolete auth keys",
                "The page checks localStorage keys that do not match current auth flow and shows static customer stats",
                "Dead or misleading surface if linked or indexed",
                "Retire, redirect, or rebuild the dashboard on top of current account data",
                "src/app/dashboard/page.tsx",
                "Open",
            ],
            [
                "UI-012",
                "Medium",
                "Profile",
                "src/app/account/profile/page.tsx",
                "Profile security panel contains hardcoded security states",
                "Password age text and notification toggle are not backed by real settings",
                "Users can mistake placeholder UI for real functionality",
                "Either wire these controls to real settings or remove them until implemented",
                "src/app/account/profile/page.tsx",
                "Open",
            ],
            [
                "UI-013",
                "High",
                "Host/Admin Mobile",
                "src/app/admin/bookings/page.tsx",
                "Bookings management is desktop-table-first and cramped on mobile",
                "Wide columns, nested actions, and dense controls compress poorly on phones",
                "Host operational UX is weak on mobile",
                "Create a mobile-first card or stacked layout for bookings",
                "src/app/admin/bookings/page.tsx",
                "Open",
            ],
            [
                "UI-014",
                "Medium",
                "Forms",
                "partner / experiences / packages / profile",
                "Required indicators and numeric guidance are inconsistent across forms",
                "Some forms show asterisks and placeholders clearly while others do not enforce or communicate numeric constraints well",
                "Confusing validation experience and bad data risk",
                "Standardize required indicators, placeholders, min values, and numeric validation patterns",
                "src/app/partner/page.tsx; src/app/admin/experiences/page.tsx; src/app/admin/packages/page.tsx; src/app/account/profile/page.tsx",
                "Open",
            ],
            [
                "UI-015",
                "Medium",
                "Design System",
                "Public/Auth/Admin surfaces",
                "The app still feels visually split across multiple generations of UI",
                "Public pages, auth pages, and admin pages use different hierarchy, spacing, and state treatments",
                "Product feels pieced together instead of intentional",
                "Apply a shared visual system for cards, forms, empty states, buttons, and tables",
                "Multiple files across src/app and src/components",
                "Open",
            ],
            [
                "UI-016",
                "Medium",
                "Trust Signals",
                "Public content",
                "Some remaining pages still rely on placeholder or fallback imagery and generic messaging",
                "There are placeholder image fallbacks and generic marketing language across several old pages",
                "Reduces confidence in the product",
                "Run a final content and media quality pass on public-facing pages",
                "src/app/events/page.tsx; src/app/explore/page.tsx; legacy pages",
                "Open",
            ],
        ],
    },
    "Backend Review": {
        "headers": [
            "ID",
            "Severity",
            "Category",
            "Route/Module",
            "Issue",
            "Current Behavior",
            "Impact",
            "What Needs To Be Done",
            "Code Reference",
            "Status",
        ],
        "rows": [
            [
                "BE-001",
                "Critical",
                "Authorization",
                "Countries API",
                "Countries create/update/delete routes have no server-side auth check",
                "Anyone who can hit the route can mutate country records",
                "Severe data integrity and admin control risk",
                "Protect POST, PUT, and DELETE with authenticated role checks",
                "src/app/api/countries/route.ts",
                "Open",
            ],
            [
                "BE-002",
                "Critical",
                "Authorization",
                "Locations API",
                "Locations create/update/delete routes have no server-side auth check",
                "Mutation relies on request body only",
                "Severe data integrity risk",
                "Protect POST, PUT, and DELETE with role-based authorization",
                "src/app/api/locations/route.ts",
                "Open",
            ],
            [
                "BE-003",
                "Critical",
                "Authorization",
                "Experiences API",
                "Experiences create/update/delete routes are publicly mutable and role checks are commented out",
                "Client can submit userId and userRole hints and the server no longer enforces the old validation",
                "Severe privilege escalation and content integrity risk",
                "Reinstate server-side role validation and require authenticated identity",
                "src/app/api/experiences/route.ts",
                "Open",
            ],
            [
                "BE-004",
                "Critical",
                "Authorization",
                "Events API",
                "Events POST route has role scoping logic but no trusted auth source is required for the route itself",
                "Mutation can be attempted without a verified authenticated actor",
                "Privilege and data integrity risk",
                "Require authenticated user context server-side before applying role logic",
                "src/app/api/events/route.ts",
                "Open",
            ],
            [
                "BE-005",
                "Critical",
                "Authorization",
                "Admin Packages API",
                "Admin package routes do not perform obvious server-side auth checks",
                "Package CRUD is exposed without verified admin or host authorization at the route layer",
                "Admin data exposure and mutation risk",
                "Add getApiUser or session-based authorization to all package routes",
                "src/app/api/admin/packages/route.ts; src/app/api/admin/packages/[id]/route.ts",
                "Open",
            ],
            [
                "BE-006",
                "Critical",
                "Authorization",
                "User Upload API",
                "Admin user image upload route is unauthenticated",
                "Image upload accepts requests without a verified admin user",
                "Storage abuse and unauthorized asset writes",
                "Require authenticated admin or authorized uploader checks before upload",
                "src/app/api/admin/users/upload/route.ts",
                "Open",
            ],
            [
                "BE-007",
                "High",
                "Authorization",
                "Admin Analytics API",
                "Analytics route lacks server-side auth",
                "Sensitive business metrics can be queried without verified access if the route is reachable",
                "Information disclosure risk",
                "Protect analytics with authenticated role checks",
                "src/app/api/admin/analytics/route.ts",
                "Open",
            ],
            [
                "BE-008",
                "High",
                "Build/Release",
                "Test Commissions API",
                "A test route blocks production build page data collection",
                "next build fails on /api/test-commissions",
                "Release blocker",
                "Remove, guard, or exclude the route from production builds",
                "src/app/api/test-commissions/route.ts",
                "Open",
            ],
            [
                "BE-009",
                "High",
                "Release Hygiene",
                "Debug/Test APIs",
                "Debug and test routes are present in the production app tree",
                "Routes like events/debug and events/test remain available in source",
                "Operational and security noise",
                "Remove or restrict test/debug routes from production",
                "src/app/api/events/debug/route.ts; src/app/api/events/test/route.ts; src/app/api/test-commissions/route.ts",
                "Open",
            ],
            [
                "BE-010",
                "High",
                "Database Config",
                "Prisma Client",
                "Prisma client hardcodes a specific datasource env var name",
                "The app expects NETLIFY_DATABASE_URL_UNPOOLED directly in runtime client construction",
                "Build and runtime fragility across environments",
                "Normalize to a single database env strategy and fail clearly when missing",
                "src/lib/prisma.ts; prisma/schema.prisma",
                "Open",
            ],
            [
                "BE-011",
                "Medium",
                "Workflow",
                "Host Approval",
                "Host approval changes role and status but does not notify the user",
                "Approval updates are DB-only side effects",
                "Operations remain manual and opaque to hosts",
                "Send emails and optionally write audit or activity events",
                "src/app/api/admin/host-approvals/[id]/route.ts; src/lib/mailer.ts",
                "Open",
            ],
            [
                "BE-012",
                "High",
                "Payments",
                "Order Creation",
                "Pending booking creation before payment swallows failures and continues",
                "The order flow logs creation problems and may proceed without a clean booking and order linkage",
                "Payment and booking reconciliation risk",
                "Fail earlier or compensate explicitly when pending booking creation fails",
                "src/app/api/order/route.ts",
                "Open",
            ],
            [
                "BE-013",
                "Medium",
                "Payments",
                "Gateway Data Model",
                "HDFC flow reuses Razorpay-specific order fields",
                "HDFC order IDs are written into razorpayOrderId fields on booking and payment records",
                "Gateway abstraction leakage and reporting confusion",
                "Create gateway-neutral payment reference fields or separate gateway metadata",
                "src/app/api/order/route.ts; prisma/schema.prisma",
                "Open",
            ],
            [
                "BE-014",
                "Medium",
                "Payments",
                "Refunds",
                "HDFC refund flow is not implemented",
                "Manual refund is logged with a TODO instead of a real gateway flow",
                "Operational gap for refund handling",
                "Implement HDFC refund API integration or refine product behavior until available",
                "src/app/api/admin/payments/[id]/route.ts",
                "Open",
            ],
            [
                "BE-015",
                "Medium",
                "Uploads",
                "Event Upload API",
                "Event upload flow reparses multipart form data later in the same request path",
                "The route reads formData, creates the event, then reads formData again to process gallery files",
                "Brittle request handling and maintenance risk",
                "Parse once and reuse structured upload data throughout the request lifecycle",
                "src/app/api/events/route.ts",
                "Open",
            ],
            [
                "BE-016",
                "Medium",
                "ORM Usage",
                "API Layer",
                "Most API routes instantiate new PrismaClient instead of sharing the singleton",
                "Connection handling is inconsistent across the API surface",
                "Potential connection churn and maintenance inconsistency",
                "Standardize on the shared prisma helper across all routes",
                "Multiple routes under src/app/api; src/lib/prisma.ts",
                "Open",
            ],
            [
                "BE-017",
                "Medium",
                "Observability",
                "API/Booking/Payments",
                "Production code contains heavy console logging",
                "Sensitive and noisy operational logs exist in booking, payment, upload, and admin flows",
                "Operational noise and potential data leakage in logs",
                "Reduce debug logging and formalize structured logging levels",
                "Multiple API routes and components",
                "Open",
            ],
            [
                "BE-018",
                "Medium",
                "Type/CI",
                "Type Checking",
                "Standalone tsc initially fails until .next types are generated",
                "tsconfig includes generated .next types directly",
                "Weak CI ergonomics and confusing typecheck setup",
                "Adjust tsconfig or CI flow so typecheck is reliable without a prior build artifact dependency",
                "tsconfig.json",
                "Open",
            ],
            [
                "BE-019",
                "Medium",
                "Testing",
                "Project Tooling",
                "No dedicated automated test script is visible",
                "package.json lacks a test command and there is no obvious API or integration suite",
                "Regression risk remains high",
                "Add automated tests for auth, bookings, payments, host approval, and CRUD permissions",
                "package.json",
                "Open",
            ],
            [
                "BE-020",
                "Low",
                "Data Model Drift",
                "Experiences CRUD",
                "The experiences route still carries stale accepted fields not present in schema",
                "Fields like notIncluded and experienceDate are accepted or commented around despite not living in the model",
                "Model and API drift plus developer confusion",
                "Align DTOs, UI forms, and schema fields consistently",
                "src/app/api/experiences/route.ts; prisma/schema.prisma",
                "Open",
            ],
        ],
    },
    "Architecture Ops": {
        "headers": [
            "ID",
            "Severity",
            "Area",
            "Issue",
            "Current Behavior",
            "Impact",
            "What Needs To Be Done",
            "Code Reference",
            "Status",
        ],
        "rows": [
            [
                "AR-001",
                "Critical",
                "Auth Architecture",
                "The app runs two auth systems in parallel",
                "NextAuth and custom JWT, localStorage, and cookie auth all influence runtime behavior",
                "High regression risk and inconsistent permission handling",
                "Consolidate around one auth and session architecture",
                "src/lib/auth.ts; src/app/api/auth/login/route.ts; src/hooks/useAuthSync.ts",
                "Open",
            ],
            [
                "AR-002",
                "High",
                "Permission Architecture",
                "Role and approval rules are duplicated in multiple UI layers",
                "Navigation, login redirect logic, withAuth wrappers, and admin layout each make access decisions",
                "Behavior drifts across screens and refresh states",
                "Move permissions and approval gating into centralized helpers or policies",
                "src/components/Navigation.tsx; src/components/withAuth.tsx; src/app/admin/layout.tsx; src/app/auth/LoginClient.tsx",
                "Open",
            ],
            [
                "AR-003",
                "Medium",
                "Role Model",
                "Role naming and modeling are inconsistent",
                "There is a Role table, an unused UserRole enum, and stale LOCATION_HEAD naming in test code while product uses SUBLOCATION_PARTNER",
                "Confusing business model and migration risk",
                "Standardize role naming and remove dead or stale role concepts",
                "prisma/schema.prisma; src/app/api/test-commissions/route.ts",
                "Open",
            ],
            [
                "AR-004",
                "Medium",
                "Codebase Hygiene",
                "Backup and broken files live inside src",
                "Committed bak and broken files remain in the application tree",
                "Maintenance noise and review confusion",
                "Move backups out of src or remove them from the repository",
                "src/app/admin/users/page.tsx.bak_20251002193346; src/app/admin/users/page.tsx.broken_20251002_195115; src/app/api/experiences/upload/route.ts.bak_20251004_220245",
                "Open",
            ],
            [
                "AR-005",
                "Medium",
                "Language/Typing",
                "The app mixes TypeScript with many legacy JS and JSX files under allowJs",
                "Key product pages still live in JS or JSX while the rest of the app uses TS",
                "Slower refactors and weaker type guarantees",
                "Gradually migrate high-traffic JS pages and components to TS and TSX",
                "tsconfig.json; src/app/event/[id]/page.jsx; src/app/experiences/[id]/page.jsx; legacy components",
                "Open",
            ],
            [
                "AR-006",
                "Medium",
                "Brand Config",
                "Brand strings and labels are repeated by hand",
                "Titles, footer copy, app labels, and dates are scattered through many pages",
                "Renames and consistency updates are expensive",
                "Centralize app metadata, legal and footer copy, and shared labels in one config module",
                "src/app/layout.tsx; src/components/Footer.tsx; src/app/admin/layout.tsx; src/app/auth/*",
                "Open",
            ],
            [
                "AR-007",
                "Medium",
                "Ops/Logging",
                "Debug logging is deeply embedded in runtime flows",
                "Bookings, payments, uploads, admin operations, and filters log verbose operational detail",
                "Noise, potential sensitive data exposure, and harder production triage",
                "Adopt structured logging with environment-aware verbosity",
                "Multiple files across src/app/api and src/components",
                "Open",
            ],
            [
                "AR-008",
                "Medium",
                "Performance",
                "The build warns that sharp is missing for image optimization",
                "Next build completes with production image optimization warnings",
                "Lower image optimization quality and performance headroom",
                "Add sharp or choose an explicit image optimization strategy",
                "next build output; package.json",
                "Open",
            ],
            [
                "AR-009",
                "Medium",
                "Frontend Stability",
                "Hook dependency warnings are widespread",
                "Many pages suppress or miss useEffect dependencies",
                "Harder-to-predict state flow and stale UI bugs",
                "Stabilize effect dependencies and extract fetch logic where needed",
                "Lint output across admin and public pages",
                "Open",
            ],
            [
                "AR-010",
                "Medium",
                "Product Surface",
                "Old and new product surfaces coexist without a clear deprecation path",
                "Legacy routes like dashboard and auth/register sit beside newer account and auth/signup flows",
                "Confusing routing and product maintenance",
                "Define the supported route surface and retire legacy pages",
                "src/app/dashboard/page.tsx; src/app/auth/register/page.tsx",
                "Open",
            ],
            [
                "AR-011",
                "Low",
                "Build/CI",
                "Typecheck workflow depends on build order",
                "tsc failed before build because generated Next types were missing, then passed after build",
                "Confusing local and CI developer experience",
                "Make the intended lint, type, and build order explicit in scripts or remove the generated-type dependency from tsconfig",
                "tsconfig.json; package.json",
                "Open",
            ],
            [
                "AR-012",
                "Low",
                "Config Strategy",
                "Environment naming is provider-specific and inconsistent",
                "NETLIFY_DATABASE_URL_UNPOOLED is used in a Next.js app otherwise aligned to Vercel and local workflows",
                "Higher deployment and configuration friction",
                "Normalize env naming and map provider-specific variables in one place",
                "prisma/schema.prisma; src/lib/prisma.ts",
                "Open",
            ],
            [
                "AR-013",
                "Low",
                "Component Design",
                "Some major pages are very large monoliths",
                "Files like admin experiences, bookings, and profile contain a lot of UI, data fetching, and mutation logic together",
                "Harder testing, review, and maintenance",
                "Split large page files into view, model, and action subcomponents",
                "src/app/admin/experiences/page.tsx; src/app/admin/bookings/page.tsx; src/app/account/profile/page.tsx",
                "Open",
            ],
            [
                "AR-014",
                "Low",
                "Schema and Feature Flags",
                "Feature behavior is often hardcoded in page components",
                "Business rules such as host permissions, app labels, pending-state UI, and dashboard visibility live directly in components",
                "Higher change cost and more regressions",
                "Extract policy and config modules for roles, labels, and feature behavior",
                "Multiple files across src/app and src/components",
                "Open",
            ],
            [
                "AR-015",
                "Low",
                "Project Tooling",
                "No obvious CI, test, or release quality gate exists in the project scripts",
                "Available scripts cover dev, build, lint, seed, and prisma only",
                "Higher risk of regressions reaching staging or production",
                "Add CI-friendly scripts for test, typecheck, and release health checks",
                "package.json",
                "Open",
            ],
        ],
    },
}


WIDTHS = {
    "Master Priority": [10, 10, 14, 38, 38, 42, 16, 48, 10],
    "UI Review": [10, 10, 14, 24, 34, 38, 30, 42, 40, 10],
    "Backend Review": [10, 10, 14, 24, 34, 38, 30, 42, 40, 10],
    "Architecture Ops": [10, 10, 18, 34, 40, 30, 42, 40, 10],
}


def col_letter(idx: int) -> str:
    result = ""
    while idx > 0:
        idx, rem = divmod(idx - 1, 26)
        result = chr(65 + rem) + result
    return result


def make_sheet_xml(headers, rows, widths):
    all_rows = [headers] + rows
    xml_rows = []
    for r_idx, row in enumerate(all_rows, start=1):
        cells = []
        for c_idx, value in enumerate(row, start=1):
            cell_ref = f"{col_letter(c_idx)}{r_idx}"
            text = escape(str(value))
            cells.append(
                f'<c r="{cell_ref}" t="inlineStr"><is><t>{text}</t></is></c>'
            )
        xml_rows.append(f'<row r="{r_idx}">' + "".join(cells) + "</row>")

    cols = []
    for idx, width in enumerate(widths, start=1):
        cols.append(
            f'<col min="{idx}" max="{idx}" width="{width}" customWidth="1"/>'
        )

    last_col = col_letter(len(headers))
    return (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
        f'<dimension ref="A1:{last_col}{len(all_rows)}"/>'
        '<sheetViews><sheetView workbookViewId="0"/></sheetViews>'
        '<sheetFormatPr defaultRowHeight="15"/>'
        f'<cols>{"".join(cols)}</cols>'
        f'<sheetData>{"".join(xml_rows)}</sheetData>'
        "</worksheet>"
    )


def build_workbook():
    os.makedirs(BASE_DIR, exist_ok=True)

    sheet_names = list(SHEETS.keys())
    workbook_sheets_xml = []
    workbook_rels_xml = []

    for idx, name in enumerate(sheet_names, start=1):
        workbook_sheets_xml.append(
            f'<sheet name="{escape(name)}" sheetId="{idx}" r:id="rId{idx}"/>'
        )
        workbook_rels_xml.append(
            f'<Relationship Id="rId{idx}" '
            'Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" '
            f'Target="worksheets/sheet{idx}.xml"/>'
        )

    styles_rid = len(sheet_names) + 1
    workbook_rels_xml.append(
        f'<Relationship Id="rId{styles_rid}" '
        'Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" '
        'Target="styles.xml"/>'
    )

    workbook_xml = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" '
        'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
        f'<sheets>{"".join(workbook_sheets_xml)}</sheets>'
        "</workbook>"
    )

    workbook_rels = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        f'{"".join(workbook_rels_xml)}'
        "</Relationships>"
    )

    content_overrides = [
        '<Override PartName="/xl/workbook.xml" '
        'ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>',
        '<Override PartName="/xl/styles.xml" '
        'ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>',
        '<Override PartName="/docProps/core.xml" '
        'ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>',
        '<Override PartName="/docProps/app.xml" '
        'ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>',
    ]

    for idx in range(1, len(sheet_names) + 1):
        content_overrides.append(
            f'<Override PartName="/xl/worksheets/sheet{idx}.xml" '
            'ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'
        )

    content_types = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
        '<Default Extension="xml" ContentType="application/xml"/>'
        f'{"".join(content_overrides)}'
        "</Types>"
    )

    root_rels = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        '<Relationship Id="rId1" '
        'Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" '
        'Target="xl/workbook.xml"/>'
        '<Relationship Id="rId2" '
        'Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" '
        'Target="docProps/core.xml"/>'
        '<Relationship Id="rId3" '
        'Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" '
        'Target="docProps/app.xml"/>'
        "</Relationships>"
    )

    styles_xml = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
        '<fonts count="1"><font><sz val="11"/><name val="Calibri"/></font></fonts>'
        '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>'
        '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>'
        '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
        '<cellXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/></cellXfs>'
        '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>'
        "</styleSheet>"
    )

    created = datetime.utcnow().strftime("%Y-%m-%dT%H:%M:%SZ")
    core_xml = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" '
        'xmlns:dc="http://purl.org/dc/elements/1.1/" '
        'xmlns:dcterms="http://purl.org/dc/terms/" '
        'xmlns:dcmitype="http://purl.org/dc/dcmitype/" '
        'xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">'
        "<dc:creator>OpenAI Codex</dc:creator>"
        "<cp:lastModifiedBy>OpenAI Codex</cp:lastModifiedBy>"
        f'<dcterms:created xsi:type="dcterms:W3CDTF">{created}</dcterms:created>'
        f'<dcterms:modified xsi:type="dcterms:W3CDTF">{created}</dcterms:modified>'
        "<dc:title>Mindset Mingle Full Codebase Audit</dc:title>"
        "</cp:coreProperties>"
    )

    app_xml = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties" '
        'xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes">'
        "<Application>Microsoft Excel</Application>"
        "</Properties>"
    )

    with zipfile.ZipFile(OUT_PATH, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("[Content_Types].xml", content_types)
        zf.writestr("_rels/.rels", root_rels)
        zf.writestr("docProps/core.xml", core_xml)
        zf.writestr("docProps/app.xml", app_xml)
        zf.writestr("xl/workbook.xml", workbook_xml)
        zf.writestr("xl/_rels/workbook.xml.rels", workbook_rels)
        zf.writestr("xl/styles.xml", styles_xml)

        for idx, name in enumerate(sheet_names, start=1):
            sheet = SHEETS[name]
            sheet_xml = make_sheet_xml(
                sheet["headers"], sheet["rows"], WIDTHS[name]
            )
            zf.writestr(f"xl/worksheets/sheet{idx}.xml", sheet_xml)


if __name__ == "__main__":
    build_workbook()
    print(OUT_PATH)
