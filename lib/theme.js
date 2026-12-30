// The store's colours. The owner picks a background and an accent; everything
// else in app/globals.css is worked out from those two, so text stays readable.

export const THEME_MODES = ["light", "dark"];

export const DEFAULT_THEME = {
  mode: "light",
  visitorToggle: false,
  light: { accent: "#f4a282", background: "#eae8e4" },
  dark: { accent: "#f4a282", background: "#23211f" },
};

// Where a visitor's own choice is kept, when the owner allows one.
export const THEME_KEY = "coffeemug_theme_v1";

const HEX = /^#[0-9a-f]{6}$/i;

// Only #rrggbb gets through, because colours end up inside a <style> tag.
function parseColour(value, fallback) {
  return typeof value === "string" && HEX.test(value)
    ? value.toLowerCase()
    : fallback;
}

function parseColours(value, fallback) {
  return {
    accent: parseColour(value?.accent, fallback.accent),
    background: parseColour(value?.background, fallback.background),
  };
}

export function parseTheme(value) {
  return {
    mode: value?.mode === "dark" ? "dark" : "light",
    visitorToggle: value?.visitorToggle === true,
    light: parseColours(value?.light, DEFAULT_THEME.light),
    dark: parseColours(value?.dark, DEFAULT_THEME.dark),
  };
}

function toRgb(hex) {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
}

// `amount` is how much of `other` goes in, from 0 to 1.
function mix(colour, other, amount) {
  const to = toRgb(other);
  return `#${toRgb(colour)
    .map((channel, i) => Math.round(channel + (to[i] - channel) * amount))
    .map((channel) => channel.toString(16).padStart(2, "0"))
    .join("")}`;
}

function rgba(hex, alpha) {
  return `rgba(${toRgb(hex).join(", ")}, ${alpha})`;
}

// As defined by WCAG.
function luminance(hex) {
  const [r, g, b] = toRgb(hex).map((channel) => {
    const c = channel / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a, b) {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
}

// Moves a colour towards black or white until it stands out enough.
function readable(colour, background, ratio, towards) {
  for (let step = 0; step < 20; step += 1) {
    const next = mix(colour, towards, step / 20);
    if (contrastRatio(next, background) >= ratio) return next;
  }
  return towards;
}

// Mid-tones leave no room for readable text or for the raised shadows.
export function backgroundProblem(colour, mode) {
  if (mode === "dark") {
    return luminance(colour) > 0.05
      ? "Too light for dark mode. Pick a darker colour."
      : null;
  }
  return luminance(colour) < 0.6
    ? "Too dark for light mode. Pick a lighter colour."
    : null;
}

const INK = "#1e1c1a";
const PAPER = "#fffdfa";

function onColour(background) {
  const best = (a, b) =>
    contrastRatio(a, background) >= contrastRatio(b, background) ? a : b;
  const soft = best(INK, PAPER);
  return contrastRatio(soft, background) >= 4.5
    ? soft
    : best("#000000", "#ffffff");
}

// The CSS variables for one mode. The names match app/globals.css.
export function themeVars({ accent, background }, mode) {
  const isDark = mode === "dark";
  const towards = isDark ? "#ffffff" : "#000000";
  const [primary, secondary, tertiary] = (
    isDark ? ["#f2efea", "#c4beb6", "#a8a199"] : [INK, "#57534e", "#6b6660"]
  ).map((colour) => readable(colour, background, 4.5, towards));
  // The default peach has hand-picked shades of its own.
  const isPeach = accent === DEFAULT_THEME.light.accent;

  return {
    "--bg": background,
    "--shadow-light": isDark
      ? "rgba(255, 255, 255, 0.06)"
      : "rgba(255, 253, 250, 0.95)",
    "--shadow-dark": isDark ? "rgba(0, 0, 0, 0.5)" : "rgba(28, 25, 23, 0.16)",
    "--shimmer": isDark
      ? "rgba(255, 255, 255, 0.07)"
      : "rgba(255, 253, 250, 0.65)",
    "--text-primary": primary,
    "--text-secondary": secondary,
    "--text-tertiary": tertiary,
    "--accent": accent,
    "--accent-hover": isPeach ? "#f09470" : mix(accent, "#000000", 0.05),
    "--accent-shadow": rgba(accent, isDark ? 0.28 : 0.48),
    "--on-accent": onColour(accent),
    "--scrim": isDark ? "rgba(0, 0, 0, 0.55)" : "rgba(28, 25, 23, 0.25)",
    // Chart bars need more contrast than the accent may have.
    "--bar": readable(isPeach ? "#c96a43" : accent, background, 3, towards),
  };
}

function cssBlock(selector, theme, mode) {
  const lines = Object.entries(themeVars(theme[mode], mode)).map(
    ([name, value]) => `${name}:${value};`
  );
  return `${selector}{color-scheme:${mode};${lines.join("")}}`;
}

// `html:root` so it wins over the defaults in globals.css, whichever loads last.
export function themeCss(theme) {
  const blocks = [cssBlock("html:root", theme, theme.mode)];
  if (theme.visitorToggle) {
    for (const mode of THEME_MODES) {
      blocks.push(cssBlock(`html:root[data-theme="${mode}"]`, theme, mode));
    }
  }
  return blocks.join("");
}

// Runs before the first paint, so a visitor's choice doesn't flash.
export function themeScript(theme) {
  const colours = JSON.stringify({
    light: theme.light.background,
    dark: theme.dark.background,
  });
  return `try{var m=localStorage.getItem("${THEME_KEY}"),c=${colours};if(m==="light"||m==="dark"){document.documentElement.dataset.theme=m;var t=document.querySelector('meta[name="theme-color"]');if(t)t.content=c[m]}}catch(e){}`;
}
