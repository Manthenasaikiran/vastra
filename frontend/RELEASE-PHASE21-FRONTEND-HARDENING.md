# Vastra — Phase 21 Frontend Hardening

## Included
- Unified Axios client across `src/api.ts` and `src/services/api.ts`.
- `withCredentials` enabled for the HttpOnly refresh-token cookie.
- Automatic single-flight access-token refresh after a 401, with one request retry.
- Logout when refresh cannot restore the session.
- Removed response-body console logging that could expose sensitive API data.
- Added a React error boundary with a safe production fallback.
- Removed the stale `OrderSuccess.tsx.tmp` artifact.
- Preserved lazy loading for admin and delivery application areas.

## Verification
- Backend migrations, Prisma generation, backend build, health, authentication and RBAC were already verified in Phase 20.
- Frontend dependency installation/build could not be completed in the packaging environment because `npm install` timed out; run `npm install` and `npm run build` locally before release.
