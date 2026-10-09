# Vastra Production Phase 1

This patch hardens the existing NestJS backend and adds the delivery-partner foundation without deleting the existing commerce APIs.

## Included

- `DELIVERY_PARTNER` user role
- RBAC decorator + guard
- JWT strategy loads the current role from PostgreSQL instead of trusting the JWT role claim
- Product writes restricted to admins; product reads remain public
- User list/create/delete restricted to admins; customer profile access is ownership-checked
- Order endpoints require JWT; customers can only create/read/cancel their own orders; admin-only global order operations
- Payment endpoints require JWT; customers can only pay their own orders; payment listing is admin-only
- Image upload is admin-only
- Wishlist reads/writes are scoped to the authenticated customer
- Delivery partner creation/listing and order assignment for admins
- Delivery partner assignment/status/location endpoints with ownership checks and a state-transition guard
- PostgreSQL/Prisma schema for delivery partners, assignments and tracking events
- Prisma migration SQL
- Explicit CORS configuration via `CORS_ORIGINS`

## Database deployment

1. Back up production PostgreSQL first.
2. Set `DATABASE_URL` in the deployment environment.
3. Run `npx prisma migrate deploy`.
4. Run `npx prisma generate`.
5. Build and deploy the NestJS service.

The development environment used for this patch could not download the Prisma query engine because outbound network access was unavailable. Therefore Prisma Client generation was not run locally; the source schema and migration are included and must be generated/applied in the normal build/deploy environment.

## Important

Do not copy the original `.env` file into source control or into a shared ZIP. Use environment/secret management in deployment.
