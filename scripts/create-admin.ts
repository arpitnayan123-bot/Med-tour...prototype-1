/**
 * Bootstrap the first administrator and primary organisation on a production database.
 *
 *   ADMIN_PASSWORD='…' npm run admin:create -- --email admin@yourclinic.com --name "Full Name" --org "Your Clinic"
 *
 * - Creates the primary organisation if the database has none, then inserts an admin user
 *   with a scrypt-hashed password and records an `admin.created` audit event.
 * - Password comes from ADMIN_PASSWORD (kept out of shell history/process args) or is generated
 *   randomly and printed once.
 * - Demo seeding is always disabled for the bootstrap so a fresh database never gets demo data.
 */
import { randomBytes } from "node:crypto";

process.env.NEXURA_DEMO_MODE = "false";

function arg(name: string) {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

const email = (arg("email") || process.env.ADMIN_EMAIL || "").trim().toLowerCase();
const name = (arg("name") || process.env.ADMIN_NAME || "Administrator").trim();
const orgName = (arg("org") || process.env.ORG_NAME || "Nexura Health").trim();
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error(
    'Usage: npm run admin:create -- --email you@example.com [--name "Full Name"] [--org "Organisation"]\n' +
      "       (set ADMIN_PASSWORD in the environment, or a strong password is generated and printed once)",
  );
  process.exit(1);
}

const generated = !process.env.ADMIN_PASSWORD;
const password = process.env.ADMIN_PASSWORD || randomBytes(18).toString("base64url");

const { createAdmin, bookingOrgId, healthSnapshot } = await import("../lib/db.ts");

try {
  const res = createAdmin({ email, name, orgName, password });
  const health = healthSnapshot();
  console.log(`Created administrator ${res.email} in organisation ${res.orgId}.`);
  console.log(`Public bookings will be owned by organisation: ${bookingOrgId()}`);
  if (generated) console.log(`Generated password (shown once — store it now): ${password}`);
  console.log(`Health: ${health.status} · schema v${health.schemaVersion} · audit events ${health.auditChain.events}`);
  process.exit(0);
} catch (e) {
  console.error(e instanceof Error ? e.message : String(e));
  process.exit(1);
}
