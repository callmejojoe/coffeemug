// Creates the admin account. Public sign-up is turned off in lib/auth.js, so
// this is the only way to add one.
//
//   ADMIN_PASSWORD='something long' npm run create-admin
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
  await auth.api.signUpEmail({
    body: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD, name: "Admin" },
  });
  console.log("Admin account created. Sign in at /login.");
} catch (error) {
  console.error(`Could not create the admin account: ${error.message}`);
  process.exitCode = 1;
} finally {
  await client.end();
}
