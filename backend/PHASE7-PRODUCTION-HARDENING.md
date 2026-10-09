# Vastra Phase 7 — Production Hardening

This phase prepares the application for staging/production verification. It does not mean the system is safe to launch without environment-specific security, payment, database, load and operational testing.

## Included

- Production startup validation for required secrets/configuration.
- Minimum 32-character JWT secret requirement in production.
- Explicit production CORS configuration.
- Security response headers.
- Request ID response header for tracing across logs/services.
- Graceful NestJS shutdown hooks.
- Global strict DTO validation with whitelist + rejection of unknown fields.
- Lightweight `/health` endpoint.
- Swagger disabled by default when `NODE_ENV=production`.

## Before production

1. Use a dedicated staging PostgreSQL database.
2. Back up the database before every migration.
3. Run `npm ci` in `backend/`.
4. Run `npx prisma generate`.
5. Run `npx prisma migrate deploy` against staging first.
6. Run `npm run build`.
7. Run unit/e2e tests and manually test customer/admin/delivery authorization.
8. Verify Razorpay test-mode payments and webhook/idempotency behavior.
9. Configure production `CORS_ORIGINS` to exact HTTPS frontend origins.
10. Configure HTTPS, WAF/reverse proxy, database backups, monitoring and alerting.
11. Perform load and security testing before accepting real customer traffic.

Do not use the production database for development or migration experiments.
