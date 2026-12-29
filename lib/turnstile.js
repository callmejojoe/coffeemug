const TIMEOUT_MS = 10_000;

// Cloudflare's codes for a token that is wrong, used, or too old. Any other
// code means a wrong key or a fault on their side, not a bot.
const TOKEN_ERRORS = ["invalid-input-response", "timeout-or-duplicate"];

const NOT_HUMAN = {
  error: "Could not confirm you're human. Please try again.",
  status: 403,
};
const UNAVAILABLE = {
  error:
    "The bot check isn't responding, so your order wasn't sent. Please try again in a minute.",
  status: 503,
};

// Cloudflare's bot check. Off until both Turnstile keys are set (see README).
// Returns null if the visitor passes, or { error, status }.
export async function botCheckProblem(token) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret || !process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY) return null;
  if (typeof token !== "string" || !token) return NOT_HUMAN;

  try {
    const response = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        body: new URLSearchParams({ secret, response: token }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      }
    );
    const result = await response.json();
    if (result.success === true) return null;

    const codes = result["error-codes"] || [];
    if (codes.some((code) => TOKEN_ERRORS.includes(code))) return NOT_HUMAN;
    throw new Error(`Turnstile answered ${response.status}: ${codes.join(", ")}`);
  } catch (error) {
    console.error("Could not run the bot check", error);
    return UNAVAILABLE;
  }
}
