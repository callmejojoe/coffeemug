// Cloudflare's bot check. Off until both Turnstile keys are set (see README).
export async function passesBotCheck(token) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret || !process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY) return true;
  if (typeof token !== "string" || !token) return false;

  const response = await fetch(
    "https://challenges.cloudflare.com/turnstile/v0/siteverify",
    { method: "POST", body: new URLSearchParams({ secret, response: token }) }
  );
  return (await response.json()).success === true;
}
