# Vastra Phase 3 — Vision Commerce Layer

This phase adds the production integration surface for two flagship experiences:

- **Find This Look** — upload a fashion reference image and send it to the configured Vastra Vision provider for visual fashion search.
- **Try It On** — upload a customer photo plus a selected garment and send it to the configured provider for virtual try-on generation.

## New backend endpoints

Authenticated endpoints:

- `POST /ai/visual-search` — multipart field `image`, optional `query`.
- `POST /ai/try-on` — multipart field `image`, plus `garmentImageUrl` or `garmentId`, optional `prompt`.

Both endpoints enforce an 8 MB image limit and accept JPG, PNG and WebP.

## Provider contract

Vastra intentionally uses a provider-agnostic gateway rather than hard-coding a particular AI vendor.

Configure:

```env
VASTRA_VISION_PROVIDER_URL=https://your-vision-gateway.example
VASTRA_VISION_PROVIDER_KEY=your-secret
```

The backend sends:

```json
{
  "mode": "VISUAL_SEARCH | TRY_ON",
  "image": { "mimeType": "image/jpeg", "base64": "..." },
  "context": {}
}
```

to:

`POST {VASTRA_VISION_PROVIDER_URL}/v1/vastra/vision`

The provider can return arbitrary JSON. The frontend expects, when available:

- `title`
- `explanation`
- `products[]`
- `imageUrl` for try-on output

This keeps the app independent of a single AI supplier and makes it possible to swap providers later.

## Frontend

`VastraAI` now includes:

- Style Me
- Find This Look
- Try It On
- My Wardrobe

The image itself is uploaded only after the user explicitly selects it. Demo mode still works without a provider, but real visual search / try-on generation requires the provider environment variables above.

## Build note

The source package does not include `node_modules`. Run `npm ci` in `backend` and `frontend` before compiling/deploying. The build environment used for packaging did not contain installed dependencies, so a clean dependency compilation was not possible here.
