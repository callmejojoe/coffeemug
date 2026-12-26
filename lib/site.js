// The site's public address, without a trailing slash.
export function siteOrigin(fallbackUrl = "http://localhost:3000") {
  return new URL(process.env.BETTER_AUTH_URL || fallbackUrl).origin;
}
