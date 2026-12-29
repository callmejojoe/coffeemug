// Sets a new admin password when the old one is lost, and signs out every
// device. While signed in, use Settings in the admin area instead.
//
//   ADMIN_PASSWORD='something long' npm run reset-admin-password
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { config } from "dotenv";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../db/auth-schema.js";
import { MIN_PASSWORD_LENGTH } from "../lib/constants.js";

config({ path: ".env.local", quiet: true });

const { ADMIN_EMAIL, ADMIN_PASSWORD, DATABASE_URL } = process.env;

if (!ADMIN_EMAIL || !ADMIN_PASSWORD || !DATABASE_URL) {
  console.error("Set DATABASE_URL, ADMIN_EMAIL, and ADMIN_PASSWORD first.");
  process.exit(1);
}
if (ADMIN_PASSWORD.length < MIN_PASSWORD_LENGTH) {
  console.error(`Use at least ${MIN_PASSWORD_LENGTH} characters.`);
  process.exit(1);
}

const client = postgres(DATABASE_URL, { prepare: false, max: 1 });
const auth = betterAuth({
  database: drizzleAdapter(drizzle(client), { provider: "pg", schema }),
  emailAndPassword: { enabled: true, minPasswordLength: MIN_PASSWORD_LENGTH },
});

try {
  const { internalAdapter, password } = await auth.$context;
  const found = await internalAdapter.findUserByEmail(ADMIN_EMAIL);
  if (!found) {
    throw new Error("there is no such account. Run create-admin instead.");
  }
  await internalAdapter.updatePassword(
    found.user.id,
    await password.hash(ADMIN_PASSWORD)
  );
  await internalAdapter.deleteUserSessions(found.user.id);
  console.log("Password changed. Sign in at /login.");
} catch (error) {
  console.error(`Could not reset the password: ${error.message}`);
  process.exitCode = 1;
} finally {
  await client.end();
}
