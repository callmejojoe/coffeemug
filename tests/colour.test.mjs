import assert from "node:assert/strict";
import { test } from "node:test";
import { hexToHsl, hslToHex } from "../lib/colour.js";

test("colours convert to slider values and back", () => {
  assert.deepEqual(hexToHsl("#ff0000"), { h: 0, s: 100, l: 50 });
  assert.deepEqual(hexToHsl("#808080"), { h: 0, s: 0, l: 50 });
  assert.equal(hslToHex({ h: 120, s: 100, l: 50 }), "#00ff00");
  assert.equal(hslToHex({ h: 360, s: 100, l: 50 }), "#ff0000");
  for (const hex of ["#000000", "#ffffff", "#ff0000", "#0000ff"]) {
    assert.equal(hslToHex(hexToHsl(hex)), hex);
  }
});
