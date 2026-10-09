# Phase 16 — Atomic Checkout & Inventory Reservation

## What this phase adds

- `POST /orders/checkout` for authenticated customers.
- Checkout uses the authenticated JWT user; the browser cannot choose another user.
- Products, variants, prices and stock are read from the database.
- Variant inventory is reserved atomically with PostgreSQL SQL.
- Legacy non-variant product stock is decremented atomically.
- Order creation, address creation, inventory reservation and cart clearing are one database transaction.
- Inventory transactions are recorded for variant reservations.
- Reserved variant inventory can later be finalized after successful payment or released on cancellation.

## Example request

```json
{
  "shippingAddress": {
    "fullName": "Vastra Customer",
    "phone": "9876543210",
    "addressLine1": "12 Fashion Street",
    "city": "Hyderabad",
    "state": "Telangana",
    "postalCode": "500001",
    "country": "India"
  },
  "cartItemIds": [11]
}
```

If `cartItemIds` is omitted, all of the authenticated customer's cart items are checked out.

## Important

This phase intentionally reserves variant inventory instead of permanently reducing variant `quantity` at cart time. Payment finalization should convert `reservedQty` into sold quantity; cancellation/payment expiry should release the reservation.

The existing legacy `POST /orders` endpoint is retained for compatibility. New customer checkout flows should use `POST /orders/checkout`.
