# Vastra — Production Fix Package

## Included fixes

- Product image upload now supports the frontend route `POST /upload/image` (the existing `POST /upload` route is retained for compatibility).
- Cloudinary is configured from Nest `ConfigService` at request time, avoiding environment-loading/order problems.
- Prisma client is configured for both the native platform and Debian OpenSSL 3, so generated clients can work across Windows development and common Linux deployments.
- Existing role-based routing remains: CUSTOMER → `/home`, ADMIN → `/admin`, DELIVERY_PARTNER → `/delivery`.

## Safe start

### Backend
```bash
cd backend
npm install
npx prisma generate
npm run build
npm run start:dev
```

Do **not** run `prisma migrate reset`. Keep the existing PostgreSQL database.

### Frontend
```bash
cd frontend
npm install
npm start
```

Open `http://localhost:3001`.

## Image upload test

Log in as an ADMIN → Products → Add Product → select an image.
The browser should call:

`POST http://localhost:3000/upload/image`

and receive the Cloudinary image URL instead of a 404.

## Roles

The role must come from the authenticated backend user. Do not let customers select ADMIN or DELIVERY_PARTNER.
