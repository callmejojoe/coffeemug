import { createHash } from "node:crypto";
import { lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { rateLimits } from "@/db/schema";
import { visitorIp } from "./visitor-ip";

// Counts this request, and returns true once the visitor has made more than
// `max` in `seconds`. Kept in the database because a serverless host runs many
// copies of the app, each with its own memory.
export async function isRateLimited(request, name, { max, seconds }) {
  const ip = visitorIp(request.headers) || "unknown";
  // Hashed so that no addresses are stored.
  const key = createHash("sha256")
    .update(`${name}:${ip}:${process.env.BETTER_AUTH_SECRET}`)
    .digest("base64url");
  const resetAt = sql`now() + ${seconds} * interval '1 second'`;
  const isOver = sql`${rateLimits.resetAt} <= now()`;

  const [{ count }] = await db
    .insert(rateLimits)
    .values({ key, count: 1, resetAt })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        count: sql`case when ${isOver} then 1 else ${rateLimits.count} + 1 end`,
        resetAt: sql`case when ${isOver} then ${resetAt} else ${rateLimits.resetAt} end`,
      },
    })
    .returning({ count: rateLimits.count });

  // Clear out old visitors now and then.
  if (Math.random() < 0.01) {
    await db.delete(rateLimits).where(lt(rateLimits.resetAt, sql`now()`));
  }

  return count > max;
}
