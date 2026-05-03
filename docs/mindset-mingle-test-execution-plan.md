# Mindset Mingle Test Execution Plan

## Objective
Provide a practical order of execution for pre-production UAT so the team can identify launch blockers quickly and then move into broader regression coverage.

## Environment Readiness Checklist
- Test environment URL is stable and accessible.
- Test credentials are available for End User, Host, Location Head, Country Head, and Admin.
- Email links resolve to the deployed environment and not localhost.
- Payment gateway test keys and test card details are available.
- Refundable and non-refundable test events exist.
- Experience data exists across multiple locations, countries, categories, dates, and prices.
- Role hierarchy test data is seeded and scoped properly.

## Phase 1: Smoke Tests
Run these first on every fresh deployment candidate.

### Public and auth smoke
- Homepage load
- Navigation and footer links
- Search entry
- Explore page load
- Signup
- Login
- Logout
- Password reset link generation

### Experience and booking smoke
- Open experience detail page
- Select package or variant
- Validate booking form
- Complete one advance-payment booking
- Complete one full-payment booking
- Verify booking appears in user dashboard

### Role access smoke
- Login as Host
- Login as Location Head
- Login as Country Head
- Login as Admin
- Confirm each dashboard opens without scope leakage

## Phase 2: Functional Regression

### End User regression
- Signup validation
- Verification flow
- Invalid login behavior
- Session handling
- Profile edit
- Filters and sorting
- Empty states
- Reviews, host profile, map, and gallery where in scope
- Refund request flow

### Host regression
- Host creation by authorized roles
- First-login setup
- Experience create, edit, submit for approval
- Status transitions draft, pending, approved, inactive, active
- Booking management
- Earnings visibility

### Country Head regression
- Create Location Head
- Create Host
- Country-scoped analytics and management
- Prevent access to global-only areas

### Location Head regression
- Create Host for assigned location only
- Location-scoped views for hosts, experiences, bookings, analytics
- Prevent access to country or global areas

### Admin regression
- User creation across roles
- Content or homepage management where available
- Commission configuration
- Refund configuration
- Reports and transaction visibility

## Phase 3: Payment and Financial Validation
- Validate advance payment equals configured commission or advance percentage.
- Validate full payment records platform commission and host net correctly.
- Validate no-commission or edge commission cases if configurable.
- Validate refundable event refund path.
- Validate non-refundable event rejection path.
- Validate payout and earnings calculations in dashboards or reports.
- Validate payment failure and timeout do not create duplicate bookings or transactions.

## Phase 4: Responsive and Browser Validation

### Desktop
- `1920x1080`
- `1366x768`
- Chrome and Edge latest

### Mobile
- `360x800`
- `390x844`
- Chrome and Safari

### Tablet
- `768x1024`
- `1024x768`
- Safari and Chrome

## Exit Criteria
- All smoke tests pass.
- No open severity-1 or severity-2 defects in launch-blocking flows.
- No payment-logic violations remain unresolved.
- No scoped-role leakage remains unresolved.
- Any intentional deviation from Figma or older test cases is documented as an accepted product change.
