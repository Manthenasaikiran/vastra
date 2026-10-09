# Vastra Phase 8 — Verification & Production Readiness

This phase does **not** declare Vastra production-ready. It establishes the release gate and staging verification process.

## 1. Required staging environment

Create a separate PostgreSQL database for staging. Do not point these commands at the live production database during verification.

Backend required environment variables:
- DATABASE_URL
- JWT_SECRET (minimum 32 characters)
- RAZORPAY_KEY_ID
- RAZORPAY_KEY_SECRET
- CLOUDINARY_CLOUD_NAME
- CLOUDINARY_API_KEY
- CLOUDINARY_API_SECRET
- CORS_ORIGINS

## 2. Backend verification

From `backend/`:

```bash
npm ci
npm run prisma:generate
npm run prisma:deploy
npm run build
npm test -- --runInBand
npm run test:e2e -- --runInBand
```

Use `prisma:deploy` only against the intended staging database for this phase.

## 3. Frontend verification

From `frontend/`:

```bash
npm ci
npm run build
npm test -- --watchAll=false --runInBand
```

## 4. Security acceptance tests

The following must all pass before production:

- CUSTOMER cannot access `/admin`.
- CUSTOMER receives 403 from admin-only APIs.
- CUSTOMER can access only their own orders, profile, wishlist, and returns.
- DELIVERY_PARTNER cannot access admin APIs.
- DELIVERY_PARTNER can access only their own delivery assignments.
- DELIVERY_PARTNER cannot modify another partner's assignment by changing an ID.
- ADMIN-only product write operations reject non-admin users.
- Payment administration rejects non-admin users.
- Upload administration rejects non-admin users.
- Production startup fails when required secrets/configuration are missing.
- Swagger is not exposed when `NODE_ENV=production`.

## 5. Commerce acceptance tests

Run with test/staging accounts and test payment credentials:

1. Register/login customer.
2. Browse product catalog.
3. Add product/variant to cart.
4. Create order.
5. Verify payment server-side.
6. Confirm order is visible only to the owning customer.
7. Admin sees the order.
8. Admin assigns delivery partner.
9. Delivery partner accepts assignment.
10. Delivery partner updates pickup/out-for-delivery/delivered states.
11. Customer sees tracking updates/notifications.
12. Customer creates an eligible return.
13. Admin approves/rejects the return.
14. Refund record follows the configured payment/refund workflow.

## 6. Production launch gates

Do not launch until these are also completed:

- Database backup and restore drill.
- Payment webhook signature and idempotency tests.
- Inventory concurrency/overselling tests.
- Rate-limit and abuse tests for login, OTP, payments and uploads.
- Dependency/security scan.
- Load test against realistic traffic.
- Error monitoring and alerting.
- Centralized logs with request IDs.
- CDN/object-storage configuration for product media.
- HTTPS and secure cookie/session configuration.
- Privacy, consumer-protection, tax/GST, payment, return/refund and other applicable legal/compliance review.
