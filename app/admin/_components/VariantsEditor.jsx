"use client";

import {
  ChevronDownIcon,
  ChevronUpIcon,
  PlusIcon,
  ShoppingBagIcon,
  TrashIcon,
} from "@/components/Icons";
import { MAX_VARIANTS, variantProblem } from "@/lib/listing-input";
import { CURRENCY_SYMBOL } from "@/lib/money";
import { moveItem } from "@/lib/move-item";
import form from "./ProductFormEditor.module.css";
import styles from "./VariantsEditor.module.css";

const FIELDS = [
  { key: "name", label: "Name", placeholder: "e.g. Large" },
  {
    key: "price",
    label: `Price (${CURRENCY_SYMBOL})`,
    type: "number",
    min: "0",
    step: "0.01",
    inputMode: "decimal",
  },
  {
    key: "stock",
    label: "Stock",
    placeholder: "Blank = unlimited",
    type: "number",
    min: "0",
    step: "1",
    inputMode: "numeric",
  },
];

// rows: [{ id, name, price, stock }], as typed. Pass error once saving has
// failed, to mark the fields that need fixing.
export default function VariantsEditor({
  rows,
  onChange,
  onAdd,
  error,
  disabled,
}) {
  function changeRow(index, changes) {
    onChange(rows.map((row, i) => (i === index ? { ...row, ...changes } : row)));
  }

  return (
    <section className={form.sectionWell} aria-label="Listing options">
      <div className={form.sectionHeader}>
        <div className={form.sectionTitleGroup}>
          <span className={form.sectionIconChip} aria-hidden="true">
            <ShoppingBagIcon size={16} />
          </span>
          <div>
            <h3 className={form.sectionTitle}>Options</h3>
            <p className={form.helperText}>
              For sizes, colors, and so on. Each has its own price and stock,
              and shoppers pick one.
            </p>
          </div>
        </div>
        <button
          type="button"
          className={form.smallBtn}
          onClick={onAdd}
          disabled={disabled || rows.length >= MAX_VARIANTS}
        >
          <PlusIcon size={16} />
          <span>Add option</span>
        </button>
      </div>

      {error ? <span className={form.fieldError}>{error}</span> : null}

      {rows.length > 0 ? (
        <div className={form.imageList}>
          {rows.map((row, index) => {
            const label = row.name.trim() || `option ${index + 1}`;
            const problem = error ? variantProblem(rows, index) : null;
            const problemId = `variant-${index}-problem`;
            return (
              <div
                key={index}
                className={styles.row}
                role="group"
                aria-label={`Option ${index + 1}`}
              >
                <div className={styles.fields}>
                  {FIELDS.map(({ key, label: fieldLabel, ...input }) => (
                    <label key={key} className={form.field}>
                      <span className={form.helperText}>{fieldLabel}</span>
                      <input
                        type="text"
                        {...input}
                        className={form.input}
                        value={row[key]}
                        onChange={(event) =>
                          changeRow(index, { [key]: event.target.value })
                        }
                        aria-invalid={problem?.field === key}
                        aria-describedby={
                          problem?.field === key ? problemId : undefined
                        }
                        disabled={disabled}
                      />
                    </label>
                  ))}
                </div>

                {problem ? (
                  <span id={problemId} className={form.fieldError}>
                    {problem.message}
                  </span>
                ) : null}

                <div className={form.imageControls}>
                  <button
                    type="button"
                    className={form.iconBtn}
                    onClick={() => onChange(moveItem(rows, index, index - 1))}
                    disabled={disabled || index === 0}
                    aria-label={`Move ${label} up`}
                  >
                    <ChevronUpIcon size={16} />
                  </button>
                  <button
                    type="button"
                    className={form.iconBtn}
                    onClick={() => onChange(moveItem(rows, index, index + 1))}
                    disabled={disabled || index === rows.length - 1}
                    aria-label={`Move ${label} down`}
                  >
                    <ChevronDownIcon size={16} />
                  </button>
                  <button
                    type="button"
                    className={form.iconBtn}
                    onClick={() => onChange(rows.filter((_, i) => i !== index))}
                    disabled={disabled}
                    aria-label={`Remove ${label}`}
                  >
                    <TrashIcon size={16} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : null}
    </section>
  );
}
