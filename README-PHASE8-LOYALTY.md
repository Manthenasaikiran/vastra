# Vastra Phase 8 — Loyalty + Membership

Adds Vastra Coins, membership tiers (Insider / Plus / Black), referral-code generation, redemption ledger, and a customer membership dashboard at `/membership`.

## Backend
- `GET /loyalty/me`
- `POST /loyalty/redeem` with `{ "points": 1000 }`
- `POST /loyalty/referral`
- Prisma models: `LoyaltyAccount`, `LoyaltyTransaction`, `LoyaltyReferral`

Run the new Prisma migration before starting production traffic.
