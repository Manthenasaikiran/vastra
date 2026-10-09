#!/usr/bin/env node
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function main() {
  const email = String(process.env.ADMIN_EMAIL || 'admin@vastra.com').trim().toLowerCase();
  const password = String(process.env.ADMIN_PASSWORD || '').trim();
  const name = String(process.env.ADMIN_NAME || 'Vastra Administrator').trim();

  if (!password || password.length < 6) {
    throw new Error('Set ADMIN_PASSWORD to a password with at least 6 characters.');
  }

  const hash = await bcrypt.hash(password, 12);

  const existing = await prisma.user.findUnique({ where: { email } });

  const user = existing
    ? await prisma.user.update({
        where: { id: existing.id },
        data: { password: hash, role: 'ADMIN', name: name || existing.name, isVerified: true },
      })
    : await prisma.user.create({
        data: { email, password: hash, role: 'ADMIN', name: name || 'Vastra Administrator', isVerified: true },
      });

  console.log(`Admin account ready: ${user.email} (id=${user.id}, role=${user.role})`);
  console.log('You can now log in through POST /auth/login.');
}

main()
  .catch((error) => {
    console.error(error.message || error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
