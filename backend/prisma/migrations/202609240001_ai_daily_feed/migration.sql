CREATE TABLE "style_interactions" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "productId" INTEGER NOT NULL,
    "action" TEXT NOT NULL,
    "context" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "style_interactions_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "style_interactions_userId_action_createdAt_idx" ON "style_interactions"("userId", "action", "createdAt");
CREATE INDEX "style_interactions_productId_action_createdAt_idx" ON "style_interactions"("productId", "action", "createdAt");
ALTER TABLE "style_interactions" ADD CONSTRAINT "style_interactions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "style_interactions" ADD CONSTRAINT "style_interactions_productId_fkey" FOREIGN KEY ("productId") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;
