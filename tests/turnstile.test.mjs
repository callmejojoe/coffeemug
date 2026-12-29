import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { botCheckProblem } from "../lib/turnstile.js";

beforeEach((t) => {
  process.env.TURNSTILE_SECRET_KEY = "secret";
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY = "site";
  t.mock.method(console, "error", () => {});
});

function answer(t, body, status = 200) {
  return t.mock.method(globalThis, "fetch", async () =>
    typeof body === "string"
      ? new Response(body, { status })
      : Response.json(body, { status })
  );
}

test("the bot check is off without both keys", async (t) => {
  const fetch = answer(t, { success: false });
  delete process.env.TURNSTILE_SECRET_KEY;
  assert.equal(await botCheckProblem("token"), null);
  assert.equal(fetch.mock.callCount(), 0);
});

test("a good token passes, a bad or missing one doesn't", async (t) => {
  answer(t, { success: true });
  assert.equal(await botCheckProblem("token"), null);
  assert.equal((await botCheckProblem("")).status, 403);
  assert.equal((await botCheckProblem({ not: "text" })).status, 403);

  answer(t, { success: false, "error-codes": ["timeout-or-duplicate"] });
  assert.equal((await botCheckProblem("token")).status, 403);
});

test("a fault at Cloudflare or a wrong key isn't blamed on the shopper", async (t) => {
  answer(t, { success: false, "error-codes": ["invalid-input-secret"] });
  assert.equal((await botCheckProblem("token")).status, 503);
  answer(t, "<h1>Bad gateway</h1>", 502);
  assert.equal((await botCheckProblem("token")).status, 503);

  t.mock.method(globalThis, "fetch", async () => {
    throw new DOMException("Timed out", "TimeoutError");
  });
  assert.equal((await botCheckProblem("token")).status, 503);
});

test("the request to Cloudflare can time out", async (t) => {
  const timeout = t.mock.method(AbortSignal, "timeout");
  const fetch = answer(t, { success: true });
  await botCheckProblem("token");
  assert.deepEqual(timeout.mock.calls[0].arguments, [10_000]);
  assert.ok(fetch.mock.calls[0].arguments[1].signal instanceof AbortSignal);
});
