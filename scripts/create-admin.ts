/* Creates a staff account. The password is read from env (never from argv/history), no defaults exist.
   ADMIN_EMAIL=owner@example.com ADMIN_NAME="Owner" ADMIN_PASSWORD='...' ADMIN_ROLE=OWNER DATABASE_URL=... npx tsx scripts/create-admin.ts */
import { hash } from "@node-rs/argon2";
import { PrismaClient } from "../src/generated/prisma/client";

const { ADMIN_EMAIL: email, ADMIN_NAME: name, ADMIN_PASSWORD: pw, ADMIN_ROLE: role = "OWNER", DATABASE_URL } = process.env;
if (!email || !name || !pw || !DATABASE_URL) throw new Error("ADMIN_EMAIL, ADMIN_NAME, ADMIN_PASSWORD and DATABASE_URL are required");
if (pw.length < 12 || !/[a-z]/.test(pw) || !/[A-Z]/.test(pw) || !/\d/.test(pw)) throw new Error("Password needs 12+ chars with upper, lower and a number");
const prisma = new PrismaClient({ datasourceUrl: DATABASE_URL });
(async () => {
  const passwordHash = await hash(pw, { algorithm: 2, memoryCost: 19456, timeCost: 2, parallelism: 1 });
  const u = await prisma.adminUser.upsert({ where: { email: email.toLowerCase() }, update: { passwordHash, name, role: role as never, active: true, failedLogins: 0, lockedUntil: null }, create: { email: email.toLowerCase(), name, passwordHash, role: role as never } });
  console.log(`ok: ${u.email} (${u.role})`);
  await prisma.$disconnect();
})().catch((e) => { console.error(e.message); process.exit(1); });
