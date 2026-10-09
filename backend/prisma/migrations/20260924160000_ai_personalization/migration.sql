CREATE TABLE "style_profiles" (
  "id" SERIAL NOT NULL,
  "userId" INTEGER NOT NULL,
  "preferredStyles" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "preferredColors" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "preferredFits" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "favoriteOccasions" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "budgetMinPaise" INTEGER,
  "budgetMaxPaise" INTEGER,
  "sizeNotes" TEXT,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "style_profiles_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "style_profiles_userId_key" ON "style_profiles"("userId");
ALTER TABLE "style_profiles" ADD CONSTRAINT "style_profiles_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "wardrobe_items" (
  "id" SERIAL NOT NULL,
  "userId" INTEGER NOT NULL,
  "name" TEXT NOT NULL,
  "category" TEXT NOT NULL,
  "color" TEXT,
  "brand" TEXT,
  "size" TEXT,
  "imageUrl" TEXT,
  "notes" TEXT,
  "isFavorite" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "wardrobe_items_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "wardrobe_items_userId_category_idx" ON "wardrobe_items"("userId", "category");
ALTER TABLE "wardrobe_items" ADD CONSTRAINT "wardrobe_items_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "saved_looks" (
  "id" SERIAL NOT NULL,
  "userId" INTEGER NOT NULL,
  "title" TEXT NOT NULL,
  "occasion" TEXT,
  "description" TEXT,
  "productIds" INTEGER[] NOT NULL DEFAULT ARRAY[]::INTEGER[],
  "wardrobeIds" INTEGER[] NOT NULL DEFAULT ARRAY[]::INTEGER[],
  "imageUrl" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "saved_looks_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "saved_looks_userId_createdAt_idx" ON "saved_looks"("userId", "createdAt");
ALTER TABLE "saved_looks" ADD CONSTRAINT "saved_looks_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
