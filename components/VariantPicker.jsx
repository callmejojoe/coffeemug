"use client";

import { useId } from "react";
import { formatMoney } from "@/lib/money";
import styles from "./VariantPicker.module.css";

// The options of a listing. Shows nothing for a listing without any.
export default function VariantPicker({ product, value, onChange, disabled }) {
  const name = useId();
  const { variants = [] } = product;
  if (variants.length === 0) return null;

  const hasPrices = variants.some(
    ({ priceMinor }) => priceMinor !== variants[0].priceMinor
  );

  return (
    <fieldset className={styles.picker} disabled={disabled}>
      <legend className={styles.legend}>Options</legend>
      <div className={styles.options}>
        {variants.map((variant) => {
          const isSoldOut = variant.stock <= 0;
          const note = isSoldOut
            ? "Sold out"
            : hasPrices
              ? formatMoney(variant.priceMinor)
              : "";
          return (
            <label key={variant.id} className={styles.option}>
              <input
                type="radio"
                name={name}
                className={styles.radio}
                checked={value === variant.id}
                onChange={() => onChange(variant.id)}
                disabled={isSoldOut}
              />
              <span className={styles.pill}>
                <span>{variant.name}</span>
                {note ? <span className={styles.note}>{note}</span> : null}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
