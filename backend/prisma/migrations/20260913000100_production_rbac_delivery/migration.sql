-- Production RBAC + delivery partner foundation.
ALTER TYPE "UserRole" ADD VALUE IF NOT EXISTS 'DELIVERY_PARTNER';
CREATE TYPE "DeliveryPartnerStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'SUSPENDED');
CREATE TYPE "DeliveryStatus" AS ENUM ('ASSIGNED', 'ACCEPTED', 'PICKED_UP', 'OUT_FOR_DELIVERY', 'DELIVERED', 'FAILED', 'CANCELLED');
CREATE TABLE "delivery_partners" (
  "id" SERIAL NOT NULL,
  "userId" INTEGER NOT NULL,
  "partnerCode" TEXT NOT NULL,
  "status" "DeliveryPartnerStatus" NOT NULL DEFAULT 'ACTIVE',
  "vehicleType" TEXT,
  "vehicleNumber" TEXT,
  "licenseNumber" TEXT,
  "isAvailable" BOOLEAN NOT NULL DEFAULT false,
  "currentLatitude" DECIMAL(10,7),
  "currentLongitude" DECIMAL(10,7),
  "lastLocationAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "delivery_partners_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "delivery_assignments" (
  "id" SERIAL NOT NULL,
  "orderId" INTEGER NOT NULL,
  "deliveryPartnerId" INTEGER NOT NULL,
  "assignedById" INTEGER NOT NULL,
  "status" "DeliveryStatus" NOT NULL DEFAULT 'ASSIGNED',
  "assignedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "acceptedAt" TIMESTAMP(3),
  "pickedUpAt" TIMESTAMP(3),
  "outForDeliveryAt" TIMESTAMP(3),
  "deliveredAt" TIMESTAMP(3),
  "failedAt" TIMESTAMP(3),
  "cancelledAt" TIMESTAMP(3),
  "failureReason" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "delivery_assignments_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "delivery_tracking_events" (
  "id" SERIAL NOT NULL,
  "deliveryAssignmentId" INTEGER NOT NULL,
  "status" "DeliveryStatus" NOT NULL,
  "latitude" DECIMAL(10,7),
  "longitude" DECIMAL(10,7),
  "note" TEXT,
  "createdById" INTEGER NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "delivery_tracking_events_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "delivery_partners_userId_key" ON "delivery_partners"("userId");
CREATE UNIQUE INDEX "delivery_partners_partnerCode_key" ON "delivery_partners"("partnerCode");
CREATE INDEX "delivery_partners_status_isAvailable_idx" ON "delivery_partners"("status", "isAvailable");
CREATE UNIQUE INDEX "delivery_assignments_orderId_key" ON "delivery_assignments"("orderId");
CREATE INDEX "delivery_assignments_deliveryPartnerId_status_idx" ON "delivery_assignments"("deliveryPartnerId", "status");
CREATE INDEX "delivery_assignments_assignedById_idx" ON "delivery_assignments"("assignedById");
CREATE INDEX "delivery_tracking_events_deliveryAssignmentId_createdAt_idx" ON "delivery_tracking_events"("deliveryAssignmentId", "createdAt");
ALTER TABLE "delivery_partners" ADD CONSTRAINT "delivery_partners_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "delivery_assignments" ADD CONSTRAINT "delivery_assignments_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "delivery_assignments" ADD CONSTRAINT "delivery_assignments_deliveryPartnerId_fkey" FOREIGN KEY ("deliveryPartnerId") REFERENCES "delivery_partners"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "delivery_assignments" ADD CONSTRAINT "delivery_assignments_assignedById_fkey" FOREIGN KEY ("assignedById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "delivery_tracking_events" ADD CONSTRAINT "delivery_tracking_events_deliveryAssignmentId_fkey" FOREIGN KEY ("deliveryAssignmentId") REFERENCES "delivery_assignments"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "delivery_tracking_events" ADD CONSTRAINT "delivery_tracking_events_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
