import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "../db";
import * as schema from "../db/auth-schema";
import { MIN_PASSWORD_LENGTH } from "./constants";
import { ipHeaders } from "./visitor-ip";

// Sign-in tries per visitor, right or wrong. Loose enough for a few typos.
const LOGIN_LIMIT = { max: 10, window: 10 * 60 }; // seconds

export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: "pg", schema }),
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
    minPasswordLength: MIN_PASSWORD_LENGTH,
  },
  rateLimit: {
    enabled: true, // the default is production only
    storage: "database",
    customRules: { "/sign-in/email": LOGIN_LIMIT },
  },
  // Better Auth skips a header that holds several addresses. Visitors it can't
  // tell apart share one limit.
  advanced: { ipAddress: { ipAddressHeaders: ipHeaders() } },
});
