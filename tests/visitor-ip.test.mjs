import assert from "node:assert/strict";
import { test } from "node:test";
import { ipHeaders, visitorIp } from "../lib/visitor-ip.js";

const read = (headers, trusted = "") =>
  visitorIp(new Headers(headers), ipHeaders(trusted));

test("the trusted header beats a faked x-forwarded-for", () => {
  const headers = { "x-real-ip": "203.0.113.7", "x-forwarded-for": "1.2.3.4" };
  assert.equal(read(headers, "X-Real-IP"), "203.0.113.7");
  assert.equal(read(headers, " x-real-ip "), "203.0.113.7");
});

test("without a trusted header, only the last forwarded address counts", () => {
  assert.equal(read({ "x-forwarded-for": "1.2.3.4, 203.0.113.7" }), "203.0.113.7");
  assert.equal(read({ "x-forwarded-for": "2001:db8::1" }), "2001:db8::1");
});

test("headers that aren't trusted are ignored", () => {
  const headers = {
    "cf-connecting-ip": "1.1.1.1",
    "x-nf-client-connection-ip": "2.2.2.2",
    "x-real-ip": "3.3.3.3",
    "x-forwarded-for": "203.0.113.7",
  };
  assert.equal(read(headers), "203.0.113.7");
});

test("a missing or broken trusted header falls back", () => {
  const forwarded = { "x-forwarded-for": "203.0.113.7" };
  assert.equal(read(forwarded, "x-real-ip"), "203.0.113.7");
  assert.equal(read({ ...forwarded, "x-real-ip": "junk" }, "x-real-ip"), "203.0.113.7");
  assert.equal(read(forwarded, "not a header:"), "203.0.113.7");
  assert.equal(read({}), null);
  assert.equal(read({ "x-forwarded-for": "junk," }), null);
});
