# Vastra Phase 6 — Social Commerce

Connect creator content to commerce.

## Added
- `GET /social/posts/:id/shop` returns active products attached to a social look, bundle subtotal and estimated creator commission.
- Discover UI includes a complete-look commerce modal.
- Product bundle data is ready for the existing cart/checkout flow.

## Next production handoff
Replace the temporary UI alert with batched cart insertion, then persist creator attribution against the eventual order/payment lifecycle.
