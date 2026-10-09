# Vastra Phase 12 — Staging Certification

Phase 12 makes the order/payment lifecycle explicit and prepares the system for real staging certification.

## Lifecycle

- PENDING -> PAID / CONFIRMED / CANCELLED
- PAID -> CONFIRMED / PROCESSING / CANCELLED
- CONFIRMED -> PROCESSING / CANCELLED
- PROCESSING -> SHIPPED / CANCELLED
- SHIPPED -> DELIVERED
- DELIVERED and CANCELLED are terminal states

Payment verification may move PENDING -> PAID and is idempotent for an already-successful payment.

## Required staging gates

1. Install dependencies from the committed lockfiles.
2. Run `npm run prisma:generate` against the staging environment.
3. Run `npm run prisma:deploy` against a disposable staging database first.
4. Run backend build and unit/e2e tests.
5. Verify anonymous catalog access.
6. Verify customer ownership for orders, payments, cart and returns.
7. Verify ADMIN-only catalog, customer, payment and delivery management APIs.
8. Verify DELIVERY_PARTNER can access only assigned deliveries.
9. Test two simultaneous checkouts against the same limited-stock SKU.
10. Test Razorpay sandbox success, failure and duplicate verification.
11. Test COD, cancellation, delivery status changes and customer notifications.
12. Review logs for secrets, payment signatures, passwords and unnecessary customer data.
13. Only after all gates pass, create the production release candidate.
