import { io } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "./auth";

export async function isAdmin() {
  // Better Auth compares the session expiry with the current time, so this has
  // to run per request and never while Next.js is prerendering.
  await io();
  const session = await auth.api.getSession({ headers: await headers() });
  return Boolean(session) && session.user.email === process.env.ADMIN_EMAIL;
}

export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/login");
}
