# Vastra Phase 15 — Production Cart Variant Foundation

## What changed
- Cart user identity is always taken from the JWT in the controller.
- `userId` is no longer accepted from the request body.
- Added optional `variantId` support for clothing size/color/SKU selections.
- Variant must belong to the requested product and be active.
- Variant stock uses `quantity - reservedQty`.
- Legacy product-only cart entries remain supported.
- Cart reads now return product + variant + inventory information.
- Added a validated `UpdateCartDto`.
- Added Swagger bearer authentication metadata to Cart endpoints.

## Important
This phase does not reserve inventory at cart-add time. Inventory reservation belongs in checkout/order creation so abandoned carts do not block stock.

Run on the development/staging machine after replacing the project:

```bat
npm ci
npm run prisma:generate
npm run build
```

Then run the existing staging migration and smoke-test workflow.
