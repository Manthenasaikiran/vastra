const { PrismaClient } = require('@prisma/client');

async function main() {
  const prisma = new PrismaClient();
  try {
    console.log('Vastra Phase 22 safe database upgrade');
    console.log('No database reset. Existing customer/order/payment data is preserved.');

    await prisma.$executeRawUnsafe(`ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "audience" TEXT DEFAULT 'UNISEX'`);
    await prisma.$executeRawUnsafe(`UPDATE "products" SET "audience" = 'UNISEX' WHERE "audience" IS NULL`);

    console.log('Product audience column is ready.');
    console.log('Phase 22 database upgrade completed successfully.');
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error('Phase 22 database upgrade failed. No reset was performed.');
  console.error(error?.message || error);
  process.exit(1);
});
