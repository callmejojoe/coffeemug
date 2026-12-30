import assert from "node:assert/strict";
import { test } from "node:test";
import {
  DEFAULT_THEME,
  backgroundProblem,
  contrastRatio,
  parseTheme,
  themeCss,
  themeScript,
  themeVars,
} from "../lib/theme.js";

test("an unsaved or broken theme falls back to the defaults", () => {
  for (const value of [undefined, null, {}, "dark", []]) {
    assert.deepEqual(parseTheme(value), DEFAULT_THEME);
  }
});

test("only plain hex colours get through", () => {
  const theme = parseTheme({
    mode: "dark",
    visitorToggle: "yes",
    dark: { accent: "red;}</style>", background: "#101010" },
  });
  assert.equal(theme.mode, "dark");
  assert.equal(theme.visitorToggle, false);
  assert.deepEqual(theme.dark, {
    accent: DEFAULT_THEME.dark.accent,
    background: "#101010",
  });
});

test("the default light theme keeps today's colours", () => {
  const vars = themeVars(DEFAULT_THEME.light, "light");
  assert.equal(vars["--text-primary"], "#1e1c1a");
  assert.equal(vars["--text-secondary"], "#57534e");
  assert.equal(vars["--text-tertiary"], "#6b6660");
  assert.equal(vars["--accent-hover"], "#f09470");
  assert.equal(vars["--on-accent"], "#1e1c1a");
  assert.equal(vars["--bar"], "#c96a43");
});

test("text stays readable on every allowed background and accent", () => {
  const backgrounds = {
    light: ["#ffffff", "#eae8e4", "#cfcfcf", "#f5d9e6", "#d4e8c8"],
    dark: ["#000000", "#23211f", "#0b1f3a", "#3a1010", "#333333"],
  };
  const accents = ["#000000", "#ffffff", "#777777", "#2244ff", "#f4a282"];

  for (const [mode, colours] of Object.entries(backgrounds)) {
    for (const background of colours) {
      assert.equal(backgroundProblem(background, mode), null, background);
      for (const accent of accents) {
        const vars = themeVars({ accent, background }, mode);
        for (const name of ["primary", "secondary", "tertiary"]) {
          assert.ok(contrastRatio(vars[`--text-${name}`], background) >= 4.5);
        }
        assert.ok(contrastRatio(vars["--on-accent"], accent) >= 4.5, accent);
        assert.ok(contrastRatio(vars["--bar"], background) >= 3);
      }
    }
  }
});

test("mid-tone backgrounds are turned down", () => {
  assert.match(backgroundProblem("#808080", "light"), /Too dark/);
  assert.match(backgroundProblem("#808080", "dark"), /Too light/);
});

test("visitor colours are only sent when the toggle is on", () => {
  assert.doesNotMatch(themeCss(DEFAULT_THEME), /data-theme/);
  const css = themeCss({ ...DEFAULT_THEME, visitorToggle: true });
  assert.match(css, /data-theme="light"/);
  assert.match(css, /data-theme="dark"/);
});

test("the early script applies only a saved light or dark", () => {
  const run = (saved) => {
    const root = { dataset: {} };
    new Function("localStorage", "document", themeScript(DEFAULT_THEME))(
      { getItem: () => saved },
      { documentElement: root, querySelector: () => null }
    );
    return root.dataset.theme;
  };
  assert.equal(run("dark"), "dark");
  assert.equal(run(null), undefined);
  assert.equal(run("blue"), undefined);
});
