import { isIP } from "node:net";

// Headers that may hold the visitor's address, best first. The one named in
// TRUSTED_IP_HEADER is set by the host, so a visitor can't fake it (see README).
export function ipHeaders(trusted = process.env.TRUSTED_IP_HEADER) {
  const name = trusted?.trim().toLowerCase();
  // Looking up a malformed header name throws, so a typo here is ignored.
  return /^[a-z0-9-]+$/.test(name || "")
    ? [name, "x-forwarded-for"]
    : ["x-forwarded-for"];
}

// Only the last address in a header counts. It was added by the nearest proxy;
// earlier ones can be made up by the visitor. Null if there is no valid one.
export function visitorIp(headers, names = ipHeaders()) {
  for (const name of names) {
    const ip = headers.get(name)?.split(",").at(-1).trim();
    if (ip && isIP(ip)) return ip;
  }
  return null;
}
