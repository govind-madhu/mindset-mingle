# Mindset Mingle — Commission Flow (Geo Hierarchy)

This document specifies how commissions are calculated and recorded when a booking is confirmed.

The commission chain is **geo-based** (not creator-based):

- **Host → Location Partner → Country Head → Admin**
- With fallbacks when a role is not configured for the booking’s location/country.

---

## 1. Overview

### 1.1 Roles
- **Host**: the experience/event host generating the booking.
- **Location Partner**: the partner assigned at the **Location** level (`Location.locationHeadId`).
- **Country Head**: assigned at the **Country** level (`Country.countryHeadId`).
- **Admin**: top-level recipient (first user with `role.name === "ADMIN"`).

### 1.2 Meaning of `commissionPercentage` (child-driven cascade)
`commissionPercentage` represents **the portion of a tier’s earned amount that moves upward** to the next tier.

Concretely:
- **Host %** decides what portion of the **booking total** moves upward into the upline pool.
- **Location Partner %** decides what portion of the **Location Partner’s earned amount** moves upward to Country Head (or Admin if Country Head missing).
- **Country Head %** decides what portion of the **Country Head’s earned amount** moves upward to Admin.

This ensures no double counting: every upstream cut is a subset of the tier below it.

---

## 2. Data Model & System References

### 2.1 Key fields (Prisma)
- **User**
  - `commissionPercentage: Float @default(0)`
  - `role` (via `Role.name`) — used to locate the Admin

- **Location**
  - `locationHeadId` → Location Partner user id (nullable)

- **Country**
  - `countryHeadId` → Country Head user id (nullable)

- **Commission** (ledger table)
  - `bookingId`: booking that generated the commission
  - `userId`: commission recipient
  - `amount`: booking total amount (reference)
  - `commissionAmount`: **net** commission retained by `userId`
  - `sourceUserId`: the Host who generated the booking
  - `status`: payout workflow state (e.g. `PENDING`)

### 2.2 Code entry points
- **Calculation**: `src/lib/commissionCalculation.ts` → `calculateAndDistributeCommissions`
- **Invocation**: `src/app/api/order/verify/route.ts` (after booking is confirmed)

---

## 3. Geo Resolution & Fallback Rules

For a booking, the system resolves geo context as follows:

- **Location**:
  - `booking.experience.location` OR `booking.event.location`
- **Country**:
  - `booking.experience.country` OR `booking.event.location.country`

From that geo scope:
- **Location Partner** = `Location.locationHeadId` (if present)
- **Country Head** = `Country.countryHeadId` (if present)
- **Admin** = first `User` where `role.name === "ADMIN"` (required)

### 3.1 Recipient selection for the Host upline pot
The Host’s upline pot is paid to the first configured tier:

1. If **Location Partner exists** → Location Partner receives the Host upline pot.
2. Else if **Country Head exists** → Country Head receives the Host upline pot.
3. Else → Admin receives the Host upline pot.

---

## 4. Calculation Rules (Formulas)

### 4.1 Definitions
Let:
- \(T\) = booking total amount
- \(p_H\) = Host commission percentage
- \(p_{LP}\) = Location Partner commission percentage
- \(p_{CH}\) = Country Head commission percentage

Percentages are treated within \([0, 100]\).

### 4.2 Host upline pot
\[
U_H = T \times \frac{p_H}{100}
\]

If \(U_H \le 0\), no commission records are created.

### 4.3 Case A — Location Partner present
Location Partner gross:
\[
G_{LP} = U_H
\]

#### A1 — Country Head present
Location Partner pays Country Head:
\[
G_{CH} = G_{LP} \times \frac{p_{LP}}{100}
\]
Location Partner net:
\[
N_{LP} = G_{LP} - G_{CH}
\]

Country Head pays Admin:
\[
G_{Admin} = G_{CH} \times \frac{p_{CH}}{100}
\]
Country Head net:
\[
N_{CH} = G_{CH} - G_{Admin}
\]

Admin net:
\[
N_{Admin} = G_{Admin}
\]

#### A2 — Country Head missing
Location Partner pays Admin directly:
\[
G_{Admin} = G_{LP} \times \frac{p_{LP}}{100}
\]
\[
N_{LP} = G_{LP} - G_{Admin}
\]
\[
N_{Admin} = G_{Admin}
\]

### 4.4 Case B — Location Partner missing, Country Head present
\[
G_{CH} = U_H
\]
\[
G_{Admin} = G_{CH} \times \frac{p_{CH}}{100}
\]
\[
N_{CH} = G_{CH} - G_{Admin}
\]
\[
N_{Admin} = G_{Admin}
\]

### 4.5 Case C — Location Partner and Country Head missing
\[
N_{Admin} = U_H
\]

---

## 5. Recording Commission Rows

For every recipient with a **net** amount \(> 0\), the system creates one `Commission` row:

- `bookingId`: current booking
- `userId`: the recipient for this tier
- `amount`: booking total \(T\)
- `commissionAmount`: recipient net amount (e.g. \(N_{LP}\), \(N_{CH}\), \(N_{Admin}\))
- `sourceUserId`: the Host user id (`hostId`)
- `status`: `PENDING`

> A single booking can create multiple commission rows (one per tier).

---

## 6. Worked Examples

### Example 1 — Location Partner and Country Head both present
Booking total \(T = 1000\)  
Host \(p_H = 10\%\)  
Location Partner \(p_{LP} = 25\%\)  
Country Head \(p_{CH} = 50\%\)

- \(U_H = 1000 \times 0.10 = 100\)
- \(G_{LP} = 100\)
- \(G_{CH} = 100 \times 0.25 = 25\)
- \(N_{LP} = 100 - 25 = 75\)
- \(G_{Admin} = 25 \times 0.50 = 12.5\)
- \(N_{CH} = 25 - 12.5 = 12.5\)
- \(N_{Admin} = 12.5\)

**Commission rows**:
- Location Partner: **75**
- Country Head: **12.5**
- Admin: **12.5**

### Example 2 — Location Partner missing, Country Head present
Booking total \(T = 1000\)  
Host \(p_H = 10\%\)  
Country Head \(p_{CH} = 50\%\)

- \(U_H = 100\)
- Admin receives \(50\)
- Country Head keeps \(50\)

### Example 3 — Both missing
Booking total \(T = 1000\)  
Host \(p_H = 10\%\)

- \(U_H = 100\)
- Admin receives **100**

---

## 7. Operational Notes & Edge Cases

- **Percentage range**: values are treated as clamped to \([0,100]\).
- **0% at a tier**: means the tier passes **nothing** upward; they keep their gross.
- **Admin missing**: calculation exits early (no rows written) and should not block booking confirmation.
- **Rounding**: amounts are stored as `Float`; final payout rounding should be handled in payout processing.
