# Vastra Phase 10 — Real-time Fashion Intelligence

Adds a contextual intelligence layer that captures user intent events, stores a current fashion context, and ranks live inventory using profile preferences, behavioral signals, budget, occasion, freshness and availability.

## API
- POST /intelligence/event
- POST /intelligence/context
- GET /intelligence/feed

## UI
- /intelligence

## Production notes
Run Prisma migration/generate against your staging database before deployment. Connect event calls from product views, saves, cart, checkout and social interactions for richer real-time ranking. Add a streaming queue and feature store at scale; this phase intentionally keeps the API/database path simple and auditable for the first production rollout.
