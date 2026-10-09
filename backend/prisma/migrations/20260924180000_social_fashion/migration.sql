CREATE TABLE "social_posts" (
  "id" SERIAL NOT NULL, "userId" INTEGER NOT NULL, "title" TEXT NOT NULL, "caption" TEXT, "imageUrl" TEXT, "occasion" TEXT, "productIds" INTEGER[] DEFAULT ARRAY[]::INTEGER[], "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "social_posts_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "social_likes" (
  "id" SERIAL NOT NULL, "postId" INTEGER NOT NULL, "userId" INTEGER NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "social_likes_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "social_comments" (
  "id" SERIAL NOT NULL, "postId" INTEGER NOT NULL, "userId" INTEGER NOT NULL, "body" TEXT NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "social_comments_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "social_follows" (
  "id" SERIAL NOT NULL, "followerId" INTEGER NOT NULL, "followingId" INTEGER NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "social_follows_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "social_likes_postId_userId_key" ON "social_likes"("postId","userId");
CREATE UNIQUE INDEX "social_follows_followerId_followingId_key" ON "social_follows"("followerId","followingId");
CREATE INDEX "social_posts_createdAt_idx" ON "social_posts"("createdAt");
CREATE INDEX "social_posts_userId_createdAt_idx" ON "social_posts"("userId","createdAt");
CREATE INDEX "social_likes_postId_createdAt_idx" ON "social_likes"("postId","createdAt");
CREATE INDEX "social_follows_followingId_createdAt_idx" ON "social_follows"("followingId","createdAt");
ALTER TABLE "social_posts" ADD CONSTRAINT "social_posts_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "social_likes" ADD CONSTRAINT "social_likes_postId_fkey" FOREIGN KEY ("postId") REFERENCES "social_posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "social_likes" ADD CONSTRAINT "social_likes_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "social_comments" ADD CONSTRAINT "social_comments_postId_fkey" FOREIGN KEY ("postId") REFERENCES "social_posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "social_comments" ADD CONSTRAINT "social_comments_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "social_follows" ADD CONSTRAINT "social_follows_followerId_fkey" FOREIGN KEY ("followerId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "social_follows" ADD CONSTRAINT "social_follows_followingId_fkey" FOREIGN KEY ("followingId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
