"use client";

import {
  DEFAULT_THEME,
  THEME_MODES,
  backgroundProblem,
  themeVars,
} from "@/lib/theme";
import ColorPicker from "./ColorPicker";
import { Section } from "./SettingsFields";
import formStyles from "./ProductFormEditor.module.css";
import styles from "./ThemeFields.module.css";

const LABELS = { light: "Light", dark: "Dark" };

const ACCENTS = [
  "#f4a282",
  "#e8b04b",
  "#8cbf88",
  "#5cbdb0",
  "#7aa7f0",
  "#b39ddb",
  "#e78fb3",
  "#c0392b",
  "#2e6b4f",
  "#2f4ea2",
];
const BACKGROUNDS = {
  light: ["#eae8e4", "#e6e9ee", "#e5ebe4", "#f0e6e6", "#efe9dc", "#f5f5f5"],
  dark: ["#23211f", "#1c1f26", "#1b231e", "#261d22", "#141414", "#000000"],
};

export default function ThemeFields({ theme, onChange, errors, disabled }) {
  const shown = theme.visitorToggle ? THEME_MODES : [theme.mode];

  function setColour(mode, key, value) {
    onChange({ ...theme, [mode]: { ...theme[mode], [key]: value } });
  }

  return (
    <Section
      title="Appearance"
      hint="Colours for the storefront and the admin area."
    >
      <fieldset className={styles.choices} disabled={disabled}>
        <legend className={formStyles.label}>
          {theme.visitorToggle ? "Visitors first see" : "Mode"}
        </legend>
        {THEME_MODES.map((mode) => (
          <label key={mode} className={styles.segment}>
            <input
              type="radio"
              name="theme-mode"
              className={styles.radio}
              checked={theme.mode === mode}
              onChange={() => onChange({ ...theme, mode })}
            />
            <span className={styles.segmentText}>{LABELS[mode]}</span>
          </label>
        ))}
      </fieldset>

      <label className={styles.toggle}>
        <input
          type="checkbox"
          role="switch"
          className={styles.switch}
          checked={theme.visitorToggle}
          disabled={disabled}
          onChange={(event) =>
            onChange({ ...theme, visitorToggle: event.target.checked })
          }
        />
        Let visitors switch between light and dark
      </label>

      <div className={styles.modes}>
        {shown.map((mode) => {
          const colours = theme[mode];
          const key = `${mode}Background`;
          const problem =
            backgroundProblem(colours.background, mode) || errors[key];

          return (
            <div key={mode} className={styles.mode}>
              <h3 className={formStyles.label}>{LABELS[mode]} colours</h3>
              <div className={styles.pickers}>
                <ColorPicker
                  label="Background"
                  value={colours.background}
                  presets={BACKGROUNDS[mode]}
                  onChange={(value) => setColour(mode, "background", value)}
                  disabled={disabled}
                  invalid={Boolean(problem)}
                />
                <ColorPicker
                  label="Accent"
                  value={colours.accent}
                  presets={ACCENTS}
                  onChange={(value) => setColour(mode, "accent", value)}
                  disabled={disabled}
                />
              </div>
              {problem ? (
                <span className={formStyles.fieldError} role="alert">
                  {problem}
                </span>
              ) : null}

              <div
                className={styles.preview}
                style={themeVars(colours, mode)}
                aria-hidden="true"
              >
                <div className={styles.card}>
                  <span className={styles.title}>Sample listing</span>
                  <span className={styles.text}>A short description.</span>
                  <span className={styles.button}>Add to cart</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <button
        type="button"
        className={`${formStyles.secondaryBtn} ${styles.reset}`}
        disabled={disabled}
        onClick={() =>
          onChange({
            ...theme,
            light: DEFAULT_THEME.light,
            dark: DEFAULT_THEME.dark,
          })
        }
      >
        Reset colours
      </button>
    </Section>
  );
}
