# PrimeMoves Swift Delivery – Firestore Security Specification

## 1. Data Invariants
1. **Default Deny:** Any collection or document path not explicitly matched is denied for both read and write.
2. **PII Isolation:** `bookings` and `customers` contain customer PII (phone, email, street addresses). `customers` is strictly admin-only. `bookings` can be created by public visitors or verified signed-in users with strict schema enforcement (`status == 'pending'`, server timestamps), while `get` and `list` on `bookings` are strictly restricted to verified admins (`isAdmin()`) or the authenticated owner (`existing().createdByUid == request.auth.uid && request.auth.uid != ''`).
3. **RBAC Enforcement:** Only verified users matching the bootstrapped owner email (`temmypes@gmail.com` with `email_verified == true`) or present in `/admins/{uid}` can manage `pricingPackages`, `promotions`, `siteContent`, `customers`, `admins`, or mutate `bookings`.
4. **Immutable Audit Fields & Server Timestamps:** `createdAt` must equal `request.time` on creation and never change on update. `updatedAt` must equal `request.time` on every write.
5. **Terminal State Locking:** Once a booking reaches `delivered` or `cancelled`, non-admins cannot mutate it; admins retain an audited override path with full `isValidBooking(incoming())` schema verification.
6. **Path & Size Hardening:** Every single-document target validates `isValidId(...)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars), and every string enforces exact min/max bounds matching `firebase-blueprint.json`.

## 2. The "Dirty Dozen" Adversarial Payloads (All Must Return PERMISSION_DENIED)
1. **Shadow Field Injection on Booking Create:** Valid booking payload plus `"isAdmin": true` -> rejected by `hasOnly(...)`.
2. **Pre-Approved Status Spoofing on Booking Create:** Creating a booking with `"status": "delivered"` instead of `"pending"` -> rejected by create status gate.
3. **Identity Spoofing on Booking Create:** Guest or User A creating a booking with `"createdByUid": "victim-uid"` -> rejected by identity integrity check.
4. **Email Spoofing Attack:** User with `email: "temmypes@gmail.com"` and `email_verified: false` attempting to list `bookings` -> rejected by `isVerified()`.
5. **PII Blanket Scraping:** Unauthenticated or non-admin User B calling `get` or `list` on `/bookings` or `/customers` -> rejected by `isAdmin()` / owner query check.
6. **Resource Poisoning via Oversized ID:** Creating `/bookings/<200-char-id>` -> rejected by `isValidId(bookingId)`.
7. **Resource Poisoning via Oversized String:** Submitting `packageDescription` of 5,000 characters -> rejected by `size() <= 400`.
8. **Timestamp Forgery:** Creating a booking with client-supplied backdated `createdAt` -> rejected by `incoming().createdAt == request.time`.
9. **Immutable Field Mutation:** Admin updating a booking while altering `createdAt` or `bookingRef` -> rejected by immutability checks and `affectedKeys().hasOnly(...)`.
10. **Value Poisoning on Update:** Updating booking `status` to `"hacked"` or a boolean -> rejected by `isValidBooking(incoming())` running first in `allow update`.
11. **Privilege Escalation on Pricing/Promotions:** Non-admin authenticated user attempting to modify `/promotions/bundle-10` price to `0` -> rejected by `isAdmin()`.
12. **Self-Admin Promotion:** Non-admin user creating `/admins/{ownUid}` -> rejected by `isAdmin()`.
