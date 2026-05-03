import os
import zipfile
from datetime import datetime
from xml.sax.saxutils import escape


BASE_DIR = r"d:\side-pani\mindsetmingle\docs"
OUT_PATH = os.path.join(BASE_DIR, "mindset-mingle-action-tracker.xlsx")
REPORT_DATE = "2026-04-29"
COMPLETED_BY = "Codex"

COMPLETED_TASK_IDS = {
    "ACT-001",
    "ACT-002",
    "ACT-003",
    "ACT-004",
    "ACT-005",
    "ACT-006",
    "ACT-007",
    "ACT-009",
    "ACT-010",
    "ACT-011",
    "ACT-014",
    "ACT-015",
    "ACT-016",
    "ACT-017",
    "ACT-026",
    "ACT-034",
    "ACT-043",
    "ACT-045",
}

IN_PROGRESS_TASK_IDS = {
    "ACT-008",
}


TASKS = [
    {
        "id": "ACT-001",
        "bucket": "Launch Blocker",
        "priority": "P1",
        "severity": "Critical",
        "workstream": "Backend",
        "area": "API Security",
        "task": "Protect countries mutation endpoints",
        "done": "POST, PUT, and DELETE on countries require trusted server-side auth and the correct admin role.",
        "owner": "Backend",
        "dependencies": "Role matrix",
        "references": "src/app/api/countries/route.ts",
    },
    {
        "id": "ACT-002",
        "bucket": "Launch Blocker",
        "priority": "P1",
        "severity": "Critical",
        "workstream": "Backend",
        "area": "API Security",
        "task": "Protect locations mutation endpoints",
        "done": "POST, PUT, and DELETE on locations require trusted server-side auth and the correct admin role.",
        "owner": "Backend",
        "dependencies": "Role matrix",
        "references": "src/app/api/locations/route.ts",
    },
    {
        "id": "ACT-003",
        "bucket": "Launch Blocker",
        "priority": "P1",
        "severity": "Critical",
        "workstream": "Backend",
        "area": "API Security",
        "task": "Protect experiences mutation endpoints and restore role enforcement",
        "done": "Create, update, and delete experience routes validate auth on the server and reject unauthorized roles.",
        "owner": "Backend",
        "dependencies": "Role matrix",
        "references": "src/app/api/experiences/route.ts",
    },
    {
        "id": "ACT-004",
        "bucket": "Launch Blocker",
        "priority": "P1",
        "severity": "Critical",
        "workstream": "Backend",
        "area": "API Security",
        "task": "Protect event creation and mutation endpoints",
        "done": "Event write routes use trusted auth data from the server instead of accepting user role information from the request body.",
        "owner": "Backend",
        "dependencies": "Shared auth helper",
        "references": "src/app/api/events/route.ts",
    },
    {
        "id": "ACT-005",
        "bucket": "Launch Blocker",
        "priority": "P1",
        "severity": "Critical",
        "workstream": "Backend",
        "area": "API Security",
        "task": "Protect admin package management endpoints",
        "done": "Package create, update, and delete APIs require admin authorization and return 403 for other roles.",
        "owner": "Backend",
        "dependencies": "Shared auth helper",
        "references": "src/app/api/admin/packages/route.ts; src/app/api/admin/packages/[id]/route.ts",
    },
    {
        "id": "ACT-006",
        "bucket": "Launch Blocker",
        "priority": "P1",
        "severity": "Critical",
        "workstream": "Backend",
        "area": "API Security",
        "task": "Protect admin analytics endpoint",
        "done": "Analytics API is only accessible to authorized admin users and is covered by a route-level auth check.",
        "owner": "Backend",
        "dependencies": "Shared auth helper",
        "references": "src/app/api/admin/analytics/route.ts",
    },
    {
        "id": "ACT-007",
        "bucket": "Launch Blocker",
        "priority": "P1",
        "severity": "Critical",
        "workstream": "Backend",
        "area": "API Security",
        "task": "Protect admin user upload endpoint",
        "done": "User upload/import APIs reject unauthenticated traffic and only allow approved admin roles.",
        "owner": "Backend",
        "dependencies": "Shared auth helper",
        "references": "src/app/api/admin/users/upload/route.ts",
    },
    {
        "id": "ACT-008",
        "bucket": "Launch Blocker",
        "priority": "P1",
        "severity": "Critical",
        "workstream": "Fullstack",
        "area": "Auth",
        "task": "Unify session and role state into one source of truth",
        "done": "NextAuth, JWT cookie, user cookie, and localStorage are no longer competing sources for access control.",
        "owner": "Fullstack",
        "dependencies": "Auth design decision",
        "references": "src/components/Navigation.tsx; src/hooks/useAuthSync.ts; src/components/withAuth.tsx; src/app/api/auth/login/route.ts",
    },
    {
        "id": "ACT-009",
        "bucket": "Launch Blocker",
        "priority": "P1",
        "severity": "Critical",
        "workstream": "Fullstack",
        "area": "Host Workflow",
        "task": "Fix approved host refresh behavior",
        "done": "After admin approval, the host dashboard and host nav remain visible after refresh because role and approval state come from trusted data.",
        "owner": "Fullstack",
        "dependencies": "Unified auth state",
        "references": "src/app/api/admin/host-approvals/[id]/route.ts; src/components/Navigation.tsx; src/components/withAuth.tsx",
    },
    {
        "id": "ACT-010",
        "bucket": "Launch Blocker",
        "priority": "P1",
        "severity": "Critical",
        "workstream": "Backend",
        "area": "Build",
        "task": "Remove or guard the build-blocking test commissions route",
        "done": "Production builds no longer execute the test commissions route during page data collection.",
        "owner": "Backend",
        "dependencies": "Environment cleanup",
        "references": "src/app/api/test-commissions/route.ts",
    },
    {
        "id": "ACT-011",
        "bucket": "Launch Blocker",
        "priority": "P1",
        "severity": "Critical",
        "workstream": "Backend",
        "area": "Database",
        "task": "Normalize Prisma datasource environment configuration",
        "done": "Prisma datasource settings work consistently across local, build, and hosted environments without undefined URL errors.",
        "owner": "Backend",
        "dependencies": "Environment variable policy",
        "references": "src/lib/prisma.ts; prisma/schema.prisma",
    },
    {
        "id": "ACT-012",
        "bucket": "Before Demo",
        "priority": "P1",
        "severity": "High",
        "workstream": "Fullstack",
        "area": "Permissions",
        "task": "Define and centralize the role access matrix",
        "done": "There is one documented role matrix and nav, page wrappers, and APIs enforce the same permissions.",
        "owner": "Fullstack",
        "dependencies": "Product decision on host capabilities",
        "references": "src/app/admin/layout.tsx; src/components/Navigation.tsx; src/components/withAuth.tsx",
    },
    {
        "id": "ACT-013",
        "bucket": "Before Demo",
        "priority": "P1",
        "severity": "High",
        "workstream": "Fullstack",
        "area": "Permissions",
        "task": "Decide whether hosts can access Packages and enforce the answer",
        "done": "Hosts either no longer see Packages anywhere or the business explicitly confirms that access and the APIs support it correctly.",
        "owner": "Fullstack",
        "dependencies": "Role matrix",
        "references": "src/app/admin/layout.tsx; package-related admin APIs",
    },
    {
        "id": "ACT-014",
        "bucket": "Before Demo",
        "priority": "P1",
        "severity": "High",
        "workstream": "Frontend",
        "area": "Navigation",
        "task": "Promote Become a Host to a dedicated CTA",
        "done": "Logged-in users can clearly find Become a Host without opening the account dropdown.",
        "owner": "Frontend",
        "dependencies": "Navigation redesign",
        "references": "src/components/Navigation.tsx",
    },
    {
        "id": "ACT-015",
        "bucket": "Before Demo",
        "priority": "P1",
        "severity": "High",
        "workstream": "Frontend",
        "area": "Forms",
        "task": "Add required-field asterisks to the Become a Host form",
        "done": "Every mandatory field in the host form is visually marked before submission.",
        "owner": "Frontend",
        "dependencies": "Form copy pass",
        "references": "src/app/partner/page.tsx",
    },
    {
        "id": "ACT-016",
        "bucket": "Before Demo",
        "priority": "P1",
        "severity": "High",
        "workstream": "Fullstack",
        "area": "Forms",
        "task": "Enforce positive numeric validation for Max Participants",
        "done": "Max Participants uses a positive min value, shows the expected placeholder, and rejects negative values on client and server.",
        "owner": "Fullstack",
        "dependencies": "Form validation pass",
        "references": "src/app/admin/experiences/page.tsx; src/app/partner/page.tsx",
    },
    {
        "id": "ACT-017",
        "bucket": "Before Demo",
        "priority": "P2",
        "severity": "Medium",
        "workstream": "Fullstack",
        "area": "Forms",
        "task": "Standardize positive numeric validation for price fields",
        "done": "Price-per-person and similar numeric fields consistently block invalid negative values and show clear error feedback.",
        "owner": "Fullstack",
        "dependencies": "Form validation pass",
        "references": "src/app/admin/experiences/page.tsx; package and event forms",
    },
    {
        "id": "ACT-018",
        "bucket": "Before Release",
        "priority": "P1",
        "severity": "High",
        "workstream": "Backend",
        "area": "Notifications",
        "task": "Send host application received email",
        "done": "A host receives a confirmation email when their application is submitted or resubmitted.",
        "owner": "Backend",
        "dependencies": "Mailer configuration",
        "references": "src/app/api/partners/hosts/route.ts; src/lib/mailer.ts",
    },
    {
        "id": "ACT-019",
        "bucket": "Before Release",
        "priority": "P1",
        "severity": "High",
        "workstream": "Backend",
        "area": "Notifications",
        "task": "Send host approval email",
        "done": "A host receives an approval email immediately after admin approval.",
        "owner": "Backend",
        "dependencies": "Mailer configuration",
        "references": "src/app/api/admin/host-approvals/[id]/route.ts; src/lib/mailer.ts",
    },
    {
        "id": "ACT-020",
        "bucket": "Before Release",
        "priority": "P1",
        "severity": "High",
        "workstream": "Backend",
        "area": "Notifications",
        "task": "Send host rejection email",
        "done": "A host receives a rejection email with the next step or retry path when their application is rejected.",
        "owner": "Backend",
        "dependencies": "Mailer configuration",
        "references": "src/app/api/admin/host-approvals/[id]/route.ts; src/lib/mailer.ts",
    },
    {
        "id": "ACT-021",
        "bucket": "Before Demo",
        "priority": "P2",
        "severity": "Medium",
        "workstream": "Frontend",
        "area": "Host Workflow",
        "task": "Clarify rejected and resubmitted host application UX",
        "done": "Rejected and resubmitted states show clear messaging, next actions, and consistent status labels.",
        "owner": "Frontend",
        "dependencies": "Notification copy",
        "references": "src/app/partner/page.tsx; related host APIs",
    },
    {
        "id": "ACT-022",
        "bucket": "Before Demo",
        "priority": "P1",
        "severity": "High",
        "workstream": "Fullstack",
        "area": "Uploads",
        "task": "Investigate and fix image upload failures after more than 4 files",
        "done": "Uploading more than four images succeeds consistently or fails with a clear validated limit that matches the product rule.",
        "owner": "Fullstack",
        "dependencies": "Upload logging and repro case",
        "references": "src/app/admin/experiences/page.tsx; src/app/api/experiences/upload/route.ts",
    },
    {
        "id": "ACT-023",
        "bucket": "Before Release",
        "priority": "P1",
        "severity": "High",
        "workstream": "Fullstack",
        "area": "Uploads",
        "task": "Add explicit image count, size, and type guardrails",
        "done": "Experience upload UI and API both enforce the same file-count, size, and MIME-type limits.",
        "owner": "Fullstack",
        "dependencies": "Product upload limits",
        "references": "src/app/admin/experiences/page.tsx; src/app/api/experiences/upload/route.ts",
    },
    {
        "id": "ACT-024",
        "bucket": "Before Release",
        "priority": "P1",
        "severity": "High",
        "workstream": "Fullstack",
        "area": "Uploads",
        "task": "Surface per-file upload failures in the UI",
        "done": "When a single file fails, the user sees which file failed and why instead of a silent partial success.",
        "owner": "Fullstack",
        "dependencies": "Upload API response redesign",
        "references": "src/app/admin/experiences/page.tsx; src/app/api/experiences/upload/route.ts",
    },
    {
        "id": "ACT-025",
        "bucket": "Before Release",
        "priority": "P2",
        "severity": "Medium",
        "workstream": "Fullstack",
        "area": "Uploads",
        "task": "Bring event uploads to the same validation and error standard",
        "done": "Event upload routes and UI match the same reliability rules used for experience uploads.",
        "owner": "Fullstack",
        "dependencies": "Experience upload hardening",
        "references": "src/app/api/events/upload/route.ts; related event admin UI",
    },
    {
        "id": "ACT-026",
        "bucket": "Before Demo",
        "priority": "P1",
        "severity": "High",
        "workstream": "Frontend",
        "area": "Trust Signals",
        "task": "Remove fabricated ratings from explore and experience detail screens",
        "done": "Ratings and review counts are shown only when backed by real review data.",
        "owner": "Frontend",
        "dependencies": "Product decision on review readiness",
        "references": "src/app/explore/page.tsx; src/app/experiences/[id]/page.jsx; src/data/countries.ts",
    },
    {
        "id": "ACT-027",
        "bucket": "Before Demo",
        "priority": "P1",
        "severity": "High",
        "workstream": "Frontend",
        "area": "Discovery",
        "task": "Align search, sorting, filters, and empty states with the requirements",
        "done": "Explore and experiences listing screens support the required filter and sort behavior, clear-all, and user-friendly empty states.",
        "owner": "Frontend",
        "dependencies": "Requirement sheet mapping",
        "references": "src/app/explore/page.tsx; src/app/experiences/page.tsx; docs/UAT and functional requirement files",
    },
    {
        "id": "ACT-028",
        "bucket": "Before Demo",
        "priority": "P2",
        "severity": "Medium",
        "workstream": "Frontend",
        "area": "Public Content",
        "task": "Audit public pages for placeholder copy, fake stats, and dummy people content",
        "done": "About, contact, and other public pages no longer contain generic placeholder content or fake business facts.",
        "owner": "Frontend",
        "dependencies": "Approved copy deck",
        "references": "Public pages across src/app/about, src/app/contact, and related sections",
    },
    {
        "id": "ACT-029",
        "bucket": "Before Demo",
        "priority": "P2",
        "severity": "Medium",
        "workstream": "Frontend",
        "area": "Branding",
        "task": "Centralize app name and brand strings",
        "done": "App name, footer text, and shared business labels come from one constants/config module instead of being repeated.",
        "owner": "Frontend",
        "dependencies": "Approved brand copy",
        "references": "src/app/layout.tsx; src/app/admin/layout.tsx; src/components/Footer.tsx; auth pages",
    },
    {
        "id": "ACT-030",
        "bucket": "Before Demo",
        "priority": "P2",
        "severity": "Medium",
        "workstream": "Frontend",
        "area": "Content Quality",
        "task": "Fix encoding glitches and corrupted text",
        "done": "Broken characters and malformed icons are removed from auth, admin, and public pages.",
        "owner": "Frontend",
        "dependencies": "Copy pass",
        "references": "src/app/auth/*; src/app/admin/bookings/page.tsx; legacy public pages",
    },
    {
        "id": "ACT-031",
        "bucket": "Before Demo",
        "priority": "P2",
        "severity": "Medium",
        "workstream": "Frontend",
        "area": "Homepage",
        "task": "Restore footer and clean homepage composition",
        "done": "Homepage uses the intended shared footer treatment and removes unused/dead imports.",
        "owner": "Frontend",
        "dependencies": "Homepage design pass",
        "references": "src/app/page.tsx",
    },
    {
        "id": "ACT-032",
        "bucket": "Before Demo",
        "priority": "P2",
        "severity": "Medium",
        "workstream": "Frontend",
        "area": "Homepage",
        "task": "Reduce hero animation intensity and support reduced motion",
        "done": "Hero auto-rotation is calmer, pausable, and respects reduced-motion preferences.",
        "owner": "Frontend",
        "dependencies": "Homepage design pass",
        "references": "src/components/LandingPage.jsx",
    },
    {
        "id": "ACT-033",
        "bucket": "Before Release",
        "priority": "P2",
        "severity": "Medium",
        "workstream": "Frontend",
        "area": "Performance",
        "task": "Replace priority raw img usage with next/image",
        "done": "High-impact public and admin screens no longer rely on raw img tags where Next.js image optimization is appropriate.",
        "owner": "Frontend",
        "dependencies": "Asset sizing review",
        "references": "Lint output across src/app and src/components",
    },
    {
        "id": "ACT-034",
        "bucket": "Before Demo",
        "priority": "P1",
        "severity": "High",
        "workstream": "Frontend",
        "area": "Mobile UX",
        "task": "Redesign host/admin bookings for mobile",
        "done": "Bookings works on mobile with a card-first or stacked layout instead of a cramped table.",
        "owner": "Frontend",
        "dependencies": "Host/admin UX pass",
        "references": "src/app/admin/bookings/page.tsx",
    },
    {
        "id": "ACT-035",
        "bucket": "Before Release",
        "priority": "P2",
        "severity": "Medium",
        "workstream": "Frontend",
        "area": "Mobile UX",
        "task": "Audit other admin tables for responsiveness",
        "done": "Major admin list/table views are usable on mobile or explicitly desktop-only by product choice.",
        "owner": "Frontend",
        "dependencies": "Bookings mobile pattern",
        "references": "Admin screens across src/app/admin",
    },
    {
        "id": "ACT-036",
        "bucket": "Before Demo",
        "priority": "P2",
        "severity": "Medium",
        "workstream": "Frontend",
        "area": "Auth UX",
        "task": "Consolidate duplicate signup/register flows",
        "done": "Only one supported registration experience remains, and legacy auth pages are retired or redirected.",
        "owner": "Frontend",
        "dependencies": "Auth flow decision",
        "references": "src/app/auth/signup/page.tsx; src/app/auth/register/page.tsx; src/app/auth/LoginClient.tsx",
    },
    {
        "id": "ACT-037",
        "bucket": "Before Demo",
        "priority": "P2",
        "severity": "Medium",
        "workstream": "Fullstack",
        "area": "Profile",
        "task": "Replace the hardcoded password age message with real data or remove it",
        "done": "Password change recency is either backed by actual stored metadata or no longer shown.",
        "owner": "Fullstack",
        "dependencies": "Security policy decision",
        "references": "src/app/account/profile/page.tsx",
    },
    {
        "id": "ACT-038",
        "bucket": "Before Demo",
        "priority": "P2",
        "severity": "Medium",
        "workstream": "Fullstack",
        "area": "Profile",
        "task": "Connect profile toggles to real settings or remove them",
        "done": "Notification and preference controls persist correctly or are hidden until the backend exists.",
        "owner": "Fullstack",
        "dependencies": "Preference model decision",
        "references": "src/app/account/profile/page.tsx",
    },
    {
        "id": "ACT-039",
        "bucket": "Before Release",
        "priority": "P1",
        "severity": "High",
        "workstream": "Backend",
        "area": "Payments",
        "task": "Review payment order creation and rollback behavior",
        "done": "Booking creation, payment intent creation, and failure handling do not leave orphaned or misleading states.",
        "owner": "Backend",
        "dependencies": "Payment flow review",
        "references": "src/app/api/order/route.ts",
    },
    {
        "id": "ACT-040",
        "bucket": "Before Release",
        "priority": "P1",
        "severity": "High",
        "workstream": "Backend",
        "area": "Payments",
        "task": "Fix cross-gateway payment field naming confusion",
        "done": "HDFC and Razorpay values are stored in clearly named fields and are no longer mixed into the same semantics.",
        "owner": "Backend",
        "dependencies": "Payment schema review",
        "references": "src/app/api/order/route.ts; payment-related models and admin payment screens",
    },
    {
        "id": "ACT-041",
        "bucket": "Before Release",
        "priority": "P2",
        "severity": "Medium",
        "workstream": "Backend",
        "area": "Payments",
        "task": "Complete HDFC refund/admin payment handling",
        "done": "Admin payment management supports the intended HDFC refund or reversal workflow without TODO gaps.",
        "owner": "Backend",
        "dependencies": "Gateway capability confirmation",
        "references": "src/app/api/admin/payments/[id]/route.ts",
    },
    {
        "id": "ACT-042",
        "bucket": "Before Release",
        "priority": "P2",
        "severity": "Medium",
        "workstream": "Backend",
        "area": "Code Health",
        "task": "Replace scattered PrismaClient instantiations with the shared singleton",
        "done": "Routes consistently import the shared Prisma helper instead of creating many client instances.",
        "owner": "Backend",
        "dependencies": "Prisma env stabilization",
        "references": "Multiple API routes under src/app/api; src/lib/prisma.ts",
    },
    {
        "id": "ACT-043",
        "bucket": "Before Release",
        "priority": "P2",
        "severity": "Medium",
        "workstream": "Backend",
        "area": "Production Safety",
        "task": "Remove debug and test routes from the production surface",
        "done": "Debug-only or test-only endpoints are deleted, environment-guarded, or moved out of the shipping app.",
        "owner": "Backend",
        "dependencies": "Route inventory",
        "references": "src/app/api/test-commissions/route.ts; src/app/api/events/debug; src/app/api/events/test",
    },
    {
        "id": "ACT-044",
        "bucket": "Before Release",
        "priority": "P3",
        "severity": "Low",
        "workstream": "Backend",
        "area": "Observability",
        "task": "Reduce verbose console logging in production code paths",
        "done": "Sensitive or noisy console logging is removed or replaced with structured logging where needed.",
        "owner": "Backend",
        "dependencies": "Logging policy",
        "references": "Payment, booking, upload, and admin routes across src/app/api",
    },
    {
        "id": "ACT-045",
        "bucket": "Before Release",
        "priority": "P2",
        "severity": "Medium",
        "workstream": "Backend",
        "area": "Build Tooling",
        "task": "Add a standalone typecheck script that works before a build",
        "done": "Type checking can run on a clean checkout without requiring .next artifacts first.",
        "owner": "Backend",
        "dependencies": "tsconfig cleanup",
        "references": "tsconfig.json; package.json",
    },
    {
        "id": "ACT-046",
        "bucket": "Before Release",
        "priority": "P2",
        "severity": "Medium",
        "workstream": "Backend",
        "area": "Build Tooling",
        "task": "Add sharp or align image/build configuration",
        "done": "Build-time image warnings are resolved and the intended production image strategy is explicit.",
        "owner": "Backend",
        "dependencies": "Deployment environment decision",
        "references": "Next.js build output; package.json",
    },
    {
        "id": "ACT-047",
        "bucket": "Before Release",
        "priority": "P2",
        "severity": "Medium",
        "workstream": "Fullstack",
        "area": "Quality",
        "task": "Add CI checks for lint, typecheck, build, and core tests",
        "done": "The repo has repeatable CI-friendly commands that fail fast when core quality gates break.",
        "owner": "Fullstack",
        "dependencies": "Test script decisions",
        "references": "package.json",
    },
    {
        "id": "ACT-048",
        "bucket": "Before Release",
        "priority": "P2",
        "severity": "Medium",
        "workstream": "Fullstack",
        "area": "Quality",
        "task": "Add automated coverage for auth, host approval, booking, and payment flows",
        "done": "Critical flows have automated tests that cover happy paths and key regressions.",
        "owner": "Fullstack",
        "dependencies": "Testing stack decision",
        "references": "Project-wide",
    },
    {
        "id": "ACT-049",
        "bucket": "Polish",
        "priority": "P3",
        "severity": "Low",
        "workstream": "Frontend",
        "area": "Performance",
        "task": "Reduce lint warnings from unstable hook patterns",
        "done": "High-signal exhaustive-deps warnings are addressed or intentionally documented.",
        "owner": "Frontend",
        "dependencies": "Component cleanup",
        "references": "Lint output across src/app and src/components",
    },
    {
        "id": "ACT-050",
        "bucket": "Polish",
        "priority": "P3",
        "severity": "Low",
        "workstream": "Frontend",
        "area": "Architecture",
        "task": "Split oversized page components into smaller modules",
        "done": "Very large pages are refactored into smaller data, view, and action components that are easier to test and review.",
        "owner": "Frontend",
        "dependencies": "Stability pass complete",
        "references": "src/app/admin/experiences/page.tsx; src/app/admin/bookings/page.tsx; src/app/account/profile/page.tsx",
    },
    {
        "id": "ACT-051",
        "bucket": "Polish",
        "priority": "P3",
        "severity": "Low",
        "workstream": "Fullstack",
        "area": "Code Hygiene",
        "task": "Remove backup and broken files from the source tree",
        "done": "Backup artifacts are removed from src so the shipping tree only contains active source files.",
        "owner": "Fullstack",
        "dependencies": "Confirm current source of truth",
        "references": "src/app/admin/users/page.tsx.bak_*; src/app/admin/users/page.tsx.broken_*; src/app/api/experiences/upload/route.ts.bak_*",
    },
    {
        "id": "ACT-052",
        "bucket": "Polish",
        "priority": "P3",
        "severity": "Low",
        "workstream": "Fullstack",
        "area": "Configuration",
        "task": "Extract shared policy and feature configuration modules",
        "done": "Role behavior, app labels, and feature-state rules are moved out of page components into reusable config or policy files.",
        "owner": "Fullstack",
        "dependencies": "Role matrix and brand constants",
        "references": "Multiple files across src/app and src/components",
    },
]


GUIDE_ROWS = [
    ["Field", "How To Use"],
    ["Status", "Suggested values: Open, In Progress, Blocked, Ready for QA, Complete, Won't Fix."],
    ["QA Status", "Suggested values: Not Started, In QA, Passed, Failed, Recheck Needed."],
    ["Bucket", "Launch Blocker = must fix before treating the product as release-ready. Before Demo = high-visibility client/demo issues. Before Release = important but can follow after the demo pass. Polish = lower-risk cleanup."],
    ["Priority", "P1 is highest urgency, then P2, then P3."],
    ["Completed By / Completed On", "Fill these when work is merged or accepted."],
    ["Notes", "Use this for blockers, implementation notes, ticket links, or QA findings."],
]


HEADERS = [
    "Action ID",
    "Bucket",
    "Priority",
    "Severity",
    "Workstream",
    "Area",
    "Task",
    "Definition Of Done",
    "Suggested Owner",
    "Dependencies",
    "Status",
    "QA Status",
    "Completed By",
    "Completed On",
    "Notes",
    "References",
]


def task_to_row(task):
    if task["id"] in COMPLETED_TASK_IDS:
        status = "Complete"
        qa_status = "Passed"
        completed_by = COMPLETED_BY
        completed_on = REPORT_DATE
        notes = "Completed in the local repair pass and verified with typecheck, lint, and build."
    elif task["id"] in IN_PROGRESS_TASK_IDS:
        status = "In Progress"
        qa_status = "In QA"
        completed_by = ""
        completed_on = ""
        notes = "Partially addressed in the local repair pass; remaining follow-up is tracked in the workbook."
    else:
        status = "Open"
        qa_status = "Not Started"
        completed_by = ""
        completed_on = ""
        notes = ""

    return [
        task["id"],
        task["bucket"],
        task["priority"],
        task["severity"],
        task["workstream"],
        task["area"],
        task["task"],
        task["done"],
        task["owner"],
        task["dependencies"],
        status,
        qa_status,
        completed_by,
        completed_on,
        notes,
        task["references"],
    ]


ALL_ROWS = [task_to_row(task) for task in TASKS]
LAUNCH_BLOCKERS = [task_to_row(task) for task in TASKS if task["bucket"] == "Launch Blocker"]
PRODUCT_FIXES = [
    task_to_row(task)
    for task in TASKS
    if task["workstream"] in {"Frontend", "Fullstack"}
]
PLATFORM_FIXES = [
    task_to_row(task)
    for task in TASKS
    if task["workstream"] in {"Backend", "Fullstack"}
]

SUMMARY_ROWS = [
    ["Field", "Value"],
    ["Last Updated", REPORT_DATE],
    ["Completed Items", str(sum(1 for task in TASKS if task["id"] in COMPLETED_TASK_IDS))],
    ["In Progress Items", str(sum(1 for task in TASKS if task["id"] in IN_PROGRESS_TASK_IDS))],
    ["Remaining Items", str(sum(1 for task in TASKS if task["id"] not in COMPLETED_TASK_IDS and task["id"] not in IN_PROGRESS_TASK_IDS))],
    ["Completed IDs", ", ".join(task["id"] for task in TASKS if task["id"] in COMPLETED_TASK_IDS)],
    ["In Progress IDs", ", ".join(task["id"] for task in TASKS if task["id"] in IN_PROGRESS_TASK_IDS)],
    ["Remaining IDs", ", ".join(task["id"] for task in TASKS if task["id"] not in COMPLETED_TASK_IDS and task["id"] not in IN_PROGRESS_TASK_IDS)],
]


SHEETS = {
    "Tracker": {
        "headers": HEADERS,
        "rows": ALL_ROWS,
    },
    "Progress Summary": {
        "headers": SUMMARY_ROWS[0],
        "rows": SUMMARY_ROWS[1:],
    },
    "Launch Blockers": {
        "headers": HEADERS,
        "rows": LAUNCH_BLOCKERS,
    },
    "Product Fixes": {
        "headers": HEADERS,
        "rows": PRODUCT_FIXES,
    },
    "Platform Fixes": {
        "headers": HEADERS,
        "rows": PLATFORM_FIXES,
    },
    "Guide": {
        "headers": GUIDE_ROWS[0],
        "rows": GUIDE_ROWS[1:],
    },
}


WIDTHS = {
    "Tracker": [12, 16, 8, 10, 12, 18, 34, 42, 16, 18, 12, 12, 16, 14, 24, 44],
    "Progress Summary": [20, 120],
    "Launch Blockers": [12, 16, 8, 10, 12, 18, 34, 42, 16, 18, 12, 12, 16, 14, 24, 44],
    "Product Fixes": [12, 16, 8, 10, 12, 18, 34, 42, 16, 18, 12, 12, 16, 14, 24, 44],
    "Platform Fixes": [12, 16, 8, 10, 12, 18, 34, 42, 16, 18, 12, 12, 16, 14, 24, 44],
    "Guide": [18, 96],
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
        "<dc:title>Mindset Mingle Action Tracker</dc:title>"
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
