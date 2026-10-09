/*
 * Vastra staging smoke checklist helper.
 * This script intentionally does not mutate the database. It verifies that
 * required staging environment variables exist before a human/E2E run.
 */
const required = ['DATABASE_URL', 'JWT_SECRET', 'RAZORPAY_KEY_ID', 'RAZORPAY_KEY_SECRET', 'CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET'];
const missing = required.filter((key) => !process.env[key]);
if (missing.length) {
  console.error(`Vastra staging smoke precheck failed. Missing: ${missing.join(', ')}`);
  process.exit(1);
}
if (String(process.env.JWT_SECRET).length < 32) {
  console.error('Vastra staging smoke precheck failed. JWT_SECRET must be at least 32 characters.');
  process.exit(1);
}
console.log('Vastra staging smoke precheck OK. Proceed with database, API and payment E2E tests.');
