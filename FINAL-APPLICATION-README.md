# VASTRA — Final Application Source Package

This package is the **actual Vastra application codebase**, not a business-plan document.

## Included

- React customer web application / installable PWA foundation
- NestJS backend API
- PostgreSQL + Prisma data model
- Authentication and role-based access
- Product catalogue, variants, inventory and wishlist
- Cart, checkout, Razorpay payment integration
- Orders, tracking, delivery-partner workflow and returns
- AI stylist with text/image/voice-oriented flow and vision gateway
- Personalization and fashion-intelligence modules
- Digital wardrobe / saved looks
- Social fashion and creator commerce modules
- Loyalty / membership foundation
- Admin and delivery dashboards
- Cloudinary image upload
- Swagger API in development
- Security headers, CORS controls and production environment checks
- Lazy-loaded frontend routes for smaller initial downloads
- Prisma schema prepared for native and Debian OpenSSL 3 environments

## Local setup

1. Install Node.js 20+ and Docker Desktop.
2. Copy `backend/.env.example` to `backend/.env` and add your own credentials.
3. Copy `frontend/.env.example` to `frontend/.env` if the API is not on `http://localhost:3000`.
4. Start PostgreSQL:

   `docker compose up -d postgres`

5. Backend:

   `cd backend`
   `npm install`
   `npx prisma generate`
   `npx prisma migrate deploy`
   `npm run build`
   `npm run start`

6. Frontend:

   `cd frontend`
   `npm install`
   `npm start`

7. Open `http://localhost:3001`.

## Production security

Never commit `backend/.env`. All payment, Cloudinary, messaging and AI secrets belong in the deployment secret manager/environment.

The package intentionally does **not** contain the credentials that were present in the development archive.

## Important

This is a full-stack application source package. External production services still require the owner's accounts/credentials (PostgreSQL, payment gateway, Cloudinary, messaging, AI/vision provider, domain/hosting, etc.).
