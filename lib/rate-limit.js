import { createHash } from "node:crypto";
import { lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { rateLimits } from "@/db/schema";

// The address the host saw. The last x-forwarded-for entry is the one added by
// the nearest proxy; earlier ones can be made up by the visitor.
function visitorIp(request) {
  const { headers } = request;
  return (
    headers.get("x-nf-client-connection-ip") ||
    headers.get("x-real-ip") ||
    headers.get("x-forwarded-for")?.split(",").at(-1).trim() ||
    "unknown"
  );
}

// Counts this request, and returns true once the visitor has made more than
// `max` in `seconds`. Kept in the database because a serverless host runs many
// copies of the app, each with its own memory.
export async function isRateLimited(request, name, { max, seconds }) {
  // Hashed so that no addresses are stored.
  const key = createHash("sha256")
    .update(`${name}:${visitorIp(request)}:${process.env.BETTER_AUTH_SECRET}`)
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
