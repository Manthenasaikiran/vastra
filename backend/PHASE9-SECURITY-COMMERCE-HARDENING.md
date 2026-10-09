# Vastra Phase 9 — Security & Commerce Hardening

## Completed in this phase

- Removed the invalid `Notification[]` relation from `DeliveryAssignment`.
- Added validated latitude/longitude DTO for delivery location updates.
- Removed customer-visible product creator/user relation from public catalog reads.
- Removed debug/request/payment logging that could expose customer, cart, OTP, or payment data.
- Kept OTP delivery response restricted to development mode; OTP is no longer written to server logs.
- Preserved server-side role checks and ownership checks from earlier phases.

## Important staging requirement

This phase still requires a real staging PostgreSQL environment before release. Run `prisma generate`, `prisma migrate deploy`, application build, unit tests, API authorization tests, payment sandbox tests, and end-to-end checkout/delivery tests in staging.

## Release blockers still outstanding

1. Payment webhook verification and idempotency.
2. Atomic inventory reservation to prevent overselling under concurrent checkout.
3. Integer-paise money migration across all order/payment calculations.
4. Secure HttpOnly refresh-token/session architecture.
5. Rate limiting and abuse protection for authentication/payment endpoints.
6. Centralized production logging, metrics, tracing, alerts, backups and restore drills.
7. Final mobile/desktop UX QA and accessibility/performance testing.
8. Full staging load/security/E2E certification.

## Delivery data minimization

Delivery-partner assignment responses now expose only operational customer/order data required for delivery. Payment records and password-bearing user objects are not returned to the delivery partner client.
