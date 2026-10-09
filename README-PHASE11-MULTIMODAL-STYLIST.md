# Vastra Phase 11 — Multimodal AI Stylist

This phase adds one unified styling workflow:

- Optional garment/outfit image upload (JPG/PNG/WebP, max 8 MB)
- Natural-language fashion brief
- Browser voice input using Web Speech API when supported
- Occasion and budget controls
- Personal profile + wardrobe-aware product ranking
- Production Vision provider handoff when `VASTRA_VISION_PROVIDER_URL` and `VASTRA_VISION_PROVIDER_KEY` are configured
- Graceful ranking fallback when a Vision provider is not configured
- Shoppable complete-look result

## Production Vision provider

Configure the backend environment:

`VASTRA_VISION_PROVIDER_URL=https://your-provider.example`
`VASTRA_VISION_PROVIDER_KEY=...`

The provider receives `POST /v1/vastra/vision` with `mode`, image base64, and fashion context. Return detected garments and matching products in the response contract expected by the UI.

## User flow

Upload a shirt/photo → say/type what the user needs → select occasion/budget → Build My Look → detected items + personalized products → Shop Complete Look.
