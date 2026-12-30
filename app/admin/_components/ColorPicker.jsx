"use client";

import { useState } from "react";
import { hexToHsl, hslToHex } from "@/lib/colour";
import styles from "./ColorPicker.module.css";

const SLIDERS = [
  { key: "h", label: "Hue", max: 360 },
  { key: "s", label: "Strength", max: 100 },
  { key: "l", label: "Lightness", max: 100 },
];

// The colours the slider runs through, with the other two values held.
function track(key, hsl) {
  const steps = key === "h" ? [0, 60, 120, 180, 240, 300, 360] : [0, 50, 100];
  const colours = steps.map((step) => hslToHex({ ...hsl, [key]: step }));
  return `linear-gradient(to right, ${colours.join(", ")})`;
}

// In place of <input type="color">, whose picker is drawn by the operating
// system. value is #rrggbb.
export default function ColorPicker({
  label,
  value,
  presets,
  onChange,
  disabled,
  invalid,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [sliders, setSliders] = useState(() => hexToHsl(value));
  const [typed, setTyped] = useState(null); // the text box, while being edited
  // Keeps the sliders where they were left, unless the colour came from
  // somewhere else. A grey has no hue of its own to work back from.
  const hsl = hslToHex(sliders) === value ? sliders : hexToHsl(value);

  function slide(key, amount) {
    const next = { ...hsl, [key]: amount };
    setSliders(next);
    onChange(hslToHex(next));
  }

  function type(text) {
    setTyped(text);
    const hex = `#${text.trim().replace(/^#/, "")}`.toLowerCase();
    if (/^#[0-9a-f]{6}$/.test(hex)) onChange(hex);
  }

  return (
    <div className={styles.picker}>
      <button
        type="button"
        className={styles.trigger}
        aria-expanded={isOpen && !disabled}
        data-invalid={invalid}
        disabled={disabled}
        onClick={() => setIsOpen((prev) => !prev)}
      >
        <span className={styles.swatch} style={{ background: value }} />
        <span className={styles.label}>{label}</span>
        <span className={styles.hex}>{value}</span>
      </button>

      {isOpen && !disabled ? (
        <div className={styles.panel} role="group" aria-label={label}>
          <div className={styles.presets}>
            {presets.map((preset) => (
              <button
                key={preset}
                type="button"
                className={styles.preset}
                style={{ background: preset }}
                aria-label={`Use ${preset}`}
                aria-pressed={preset === value}
                onClick={() => onChange(preset)}
              />
            ))}
          </div>

          {SLIDERS.map(({ key, label: name, max }) => (
            <label key={key} className={styles.sliderRow}>
              <span>{name}</span>
              <input
                type="range"
                className={styles.slider}
                min="0"
                max={max}
                value={hsl[key]}
                style={{ "--track": track(key, hsl) }}
                onChange={(event) => slide(key, Number(event.target.value))}
              />
            </label>
          ))}

          <label className={styles.sliderRow}>
            <span>Code</span>
            <input
              type="text"
              className={styles.code}
              value={typed ?? value}
              maxLength={7}
              spellCheck={false}
              autoCapitalize="off"
              onChange={(event) => type(event.target.value)}
              onBlur={() => setTyped(null)}
              onKeyDown={(event) => {
                // Enter would save the whole settings form.
                if (event.key === "Enter") event.preventDefault();
              }}
            />
          </label>
        </div>
      ) : null}
    </div>
  );
}
