# Vastra Phase 2 — AI Personalization Engine

This build adds a real authenticated AI-commerce foundation instead of demo-only state.

## Added
- Persistent customer style profile
- Persistent digital wardrobe
- Persistent saved looks
- Authenticated `/ai/style` endpoint that ranks live catalogue inventory using occasion, prompt, budget and saved preferences
- Live wardrobe retrieval
- Saved-look persistence
- Frontend Vastra AI page now calls the backend when signed in and displays live inventory matches
- Prisma migration for all AI personalization tables

## Production AI
The current service is deliberately provider-neutral and works without an external model by using deterministic catalogue ranking. Connect the vision/generative provider behind `AiService.style()` for production virtual try-on and natural-language styling.

## Database
Run:

```bash
npm install
npx prisma generate
npx prisma migrate deploy
npm run build
```

Never commit real API keys. Populate `backend/.env` from `backend/.env.example` in each environment.
