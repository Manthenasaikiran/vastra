CREATE TABLE "creator_profiles" (
  "id" SERIAL NOT NULL, "userId" INTEGER NOT NULL, "handle" TEXT NOT NULL, "bio" TEXT, "niche" TEXT, "commissionRate" DOUBLE PRECISION NOT NULL DEFAULT 0.1, "verified" BOOLEAN NOT NULL DEFAULT false, "isActive" BOOLEAN NOT NULL DEFAULT true, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "creator_profiles_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "creator_profiles_userId_key" ON "creator_profiles"("userId");
CREATE UNIQUE INDEX "creator_profiles_handle_key" ON "creator_profiles"("handle");
CREATE INDEX "creator_profiles_isActive_verified_idx" ON "creator_profiles"("isActive", "verified");
ALTER TABLE "creator_profiles" ADD CONSTRAINT "creator_profiles_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "creator_collections" (
  "id" SERIAL NOT NULL, "creatorId" INTEGER NOT NULL, "title" TEXT NOT NULL, "description" TEXT, "imageUrl" TEXT, "productIds" INTEGER[] DEFAULT ARRAY[]::INTEGER[], "isActive" BOOLEAN NOT NULL DEFAULT true, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "creator_collections_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "creator_collections_creatorId_createdAt_idx" ON "creator_collections"("creatorId", "createdAt");
ALTER TABLE "creator_collections" ADD CONSTRAINT "creator_collections_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "creator_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "creator_clicks" (
  "id" SERIAL NOT NULL, "creatorId" INTEGER NOT NULL, "postId" INTEGER, "collectionId" INTEGER, "referralCode" TEXT NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "creator_clicks_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "creator_clicks_referralCode_key" ON "creator_clicks"("referralCode");
CREATE INDEX "creator_clicks_creatorId_createdAt_idx" ON "creator_clicks"("creatorId", "createdAt");
ALTER TABLE "creator_clicks" ADD CONSTRAINT "creator_clicks_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "creator_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "creator_commissions" (
  "id" SERIAL NOT NULL, "creatorId" INTEGER NOT NULL, "orderId" INTEGER, "sourcePostId" INTEGER, "sourceCollectionId" INTEGER, "referralCode" TEXT, "grossAmountPaise" INTEGER NOT NULL, "commissionPaise" INTEGER NOT NULL, "status" TEXT NOT NULL DEFAULT 'PENDING', "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "paidAt" TIMESTAMP(3),
  CONSTRAINT "creator_commissions_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "creator_commissions_creatorId_status_createdAt_idx" ON "creator_commissions"("creatorId", "status", "createdAt");
ALTER TABLE "creator_commissions" ADD CONSTRAINT "creator_commissions_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "creator_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
