#!/usr/bin/env node
const required = [
  'DATABASE_URL',
  'JWT_SECRET',
  'RAZORPAY_KEY_ID',
  'RAZORPAY_KEY_SECRET',
  'CLOUDINARY_CLOUD_NAME',
  'CLOUDINARY_API_KEY',
  'CLOUDINARY_API_SECRET',
  'CORS_ORIGINS',
];
const missing = required.filter((key) => !String(process.env[key] || '').trim());
if (process.env.NODE_ENV === 'production' && missing.length) {
  console.error(`Missing production variables: ${missing.join(', ')}`);
  process.exit(1);
}
if (process.env.NODE_ENV === 'production' && String(process.env.JWT_SECRET || '').length < 32) {
  console.error('JWT_SECRET must be at least 32 characters in production.');
  process.exit(1);
}
console.log(`Vastra preflight OK (${process.env.NODE_ENV || 'development'}).`);
