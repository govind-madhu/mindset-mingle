# Mindset Mingle - Commission Flow (Geo Hierarchy)

This document explains how commissions are calculated and recorded after a booking is confirmed.

The current flow is geo-based, not creator-chain based:

- `Host -> Location Head -> Country Head -> Admin`
- If a level is missing, the amount falls through to the next available level.

## 1. Role Flow

### 1.1 Roles involved
- `Host`: the owner of the experience or event that received the booking
- `Location Head`: the user linked by `Location.locationHeadId`
- `Country Head`: the user linked by `Country.countryHeadId`
- `Admin`: the first user whose role is `ADMIN`

### 1.2 What each percentage means in the current implementation
The current code uses percentages in two slightly different ways:

- `Host.commissionPercentage` = the share the host keeps from the booking total
- `Location Head.commissionPercentage` = the portion of the location-level gross that moves upward
- `Country Head.commissionPercentage` = the portion of the country-level gross that moves upward

That means:

1. The host keeps their configured share first.
2. The remaining amount becomes the upline pool.
3. That pool is then passed up through Location Head, Country Head, and Admin according to each upstream percentage.

## 2. System References

### 2.1 Main fields
- `User.commissionPercentage`
- `Location.locationHeadId`
- `Country.countryHeadId`
- `Commission.bookingId`
- `Commission.userId`
- `Commission.amount`
- `Commission.commissionAmount`
- `Commission.roleLevel`
- `Commission.sourceUserId`
- `Commission.status`

### 2.2 Main code paths
- Calculation: [src/lib/commissionCalculation.ts](D:/side-pani/mindset-mingle/src/lib/commissionCalculation.ts)
- Trigger after payment verification: [src/app/api/order/verify/route.ts](D:/side-pani/mindset-mingle/src/app/api/order/verify/route.ts)
- Frontend user view: [src/app/account/commissions/page.tsx](D:/side-pani/mindset-mingle/src/app/account/commissions/page.tsx)
- User commission API: [src/app/api/commissions/route.ts](D:/side-pani/mindset-mingle/src/app/api/commissions/route.ts)
- Admin commission view: [src/app/admin/commissions/page.tsx](D:/side-pani/mindset-mingle/src/app/admin/commissions/page.tsx)

## 3. Geo Resolution Rules

For each confirmed booking:

- `Location` comes from:
  - `booking.experience.location`, or
  - `booking.event.location`
- `Country` comes from:
  - `booking.experience.country`, or
  - `booking.event.location.country`

From that geo scope:

- `Location Head` = `Location.locationHeadId`
- `Country Head` = `Country.countryHeadId`
- `Admin` = first user with role `ADMIN`

## 4. Calculation Logic

Let:

- `T` = booking total amount
- `pH` = host commission percentage
- `pL` = location head commission percentage
- `pC` = country head commission percentage

All percentages are clamped to `0..100`.

### 4.1 Host share

The host keeps:

`hostNet = T * pH / 100`

The remaining amount becomes the upline pool:

`uplinePool = T - hostNet`

The host always gets a `HOST` commission row when `hostNet > 0`.

### 4.2 If a Location Head exists

The Location Head receives the upline pool as their gross amount:

`locationGross = uplinePool`

The amount passed upward from Location Head is:

`locationUpAmount = locationGross * pL / 100`

If a Country Head exists:

- `locationNet = locationGross - locationUpAmount`
- `countryGross = locationUpAmount`

Then the Country Head passes upward:

`countryUpAmount = countryGross * pC / 100`

So:

- `countryNet = countryGross - countryUpAmount`
- `adminNet = countryUpAmount`

If a Country Head does not exist:

- `locationNet = locationGross - locationUpAmount`
- `adminNet = locationUpAmount`

### 4.3 If Location Head is missing but Country Head exists

- `countryGross = uplinePool`
- `countryUpAmount = countryGross * pC / 100`
- `countryNet = countryGross - countryUpAmount`
- `adminNet = countryUpAmount`

### 4.4 If both Location Head and Country Head are missing

- `adminNet = uplinePool`

## 5. Commission Rows Written

For every recipient whose final net amount is greater than zero, one `Commission` row is created with:

- `bookingId`: the confirmed booking
- `userId`: the recipient
- `amount`: the booking total
- `commissionAmount`: the recipient's final net share
- `roleLevel`: `HOST`, `SUBLOCATION_PARTNER`, `COUNTRY_HEAD`, or `ADMIN`
- `sourceUserId`: the host who originated the booking
- `status`: `PENDING`

A single booking can create multiple commission rows.

## 6. Frontend Visibility

### 6.1 Host
Hosts should see their payout rows in:

- [account commissions page](D:/side-pani/mindset-mingle/src/app/account/commissions/page.tsx)

The API already filters commission rows by the logged-in user, so a host sees only their own commission entries.

### 6.2 Location Head / Country Head
Location Heads and Country Heads also see their own rows on the same frontend page:

- [account commissions page](D:/side-pani/mindset-mingle/src/app/account/commissions/page.tsx)

### 6.3 Admin
Admins review the broader ledger from:

- [admin commissions page](D:/side-pani/mindset-mingle/src/app/admin/commissions/page.tsx)

## 7. Worked Example

Booking total: `1000`

- Host percentage = `20`
- Location Head percentage = `25`
- Country Head percentage = `50`

Step 1:

- Host keeps `200`
- Upline pool becomes `800`

Step 2:

- Location Head gross = `800`
- Location Head passes up `200`
- Location Head keeps `600`

Step 3:

- Country Head gross = `200`
- Country Head passes up `100`
- Country Head keeps `100`

Step 4:

- Admin keeps `100`

Final rows:

- Host: `200`
- Location Head: `600`
- Country Head: `100`
- Admin: `100`

## 8. Branch Review Note

As of this review, there is no newer host commission-flow implementation sitting in another active branch.

The only commission-related diff still ahead of `main` is in `origin/Dev-0.0.2`, and it affects the admin commission screen/API only, not the host commission calculation flow.
