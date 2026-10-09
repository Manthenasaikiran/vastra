# Vastra Phase 5 — Social Fashion Engine

Adds a production-oriented social layer for fashion discovery:

- Personalized feed endpoint with followed creators and fallback popular posts
- Fashion posts with shoppable product ID arrays
- Likes with unique per-user constraint
- Comments
- Creator follow/unfollow
- Creator profile endpoint
- React UI at `/discover`
- Create Look, Follow, Like, Comments and Shop This Look surfaces

## Database
Run:

```bash
npx prisma migrate deploy
npx prisma generate
```

Migration: `20260924180000_social_fashion`.

## Product next step
Connect `Shop this look` to a product bundle/cart action and add creator verification, moderation, image upload, reporting, notifications and ranking signals before public launch.
