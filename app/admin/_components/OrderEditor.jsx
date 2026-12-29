"use client";

import { useState } from "react";
import Dialog from "@/components/Dialog";
import {
  AlertCircleIcon,
  CheckIcon,
  CloseIcon,
  TrashIcon,
} from "@/components/Icons";
import { CURRENCY_SYMBOL, formatMoney } from "@/lib/money";
import { orderTotalMinor } from "@/lib/order-items";
import { itemName } from "@/lib/variants";
import { deleteOrderAction, saveOrderAction } from "../orders/actions";
import dialogStyles from "@/components/OrderDialog.module.css";
import form from "./ProductFormEditor.module.css";
import styles from "./OrdersManager.module.css";

const FIELDS = [
  { key: "customerName", label: "Customer name" },
  { key: "customerPhone", label: "Phone number", type: "tel" },
  { key: "deliveryNote", label: "Delivery note", multiline: true },
  {
    key: "adminNote",
    label: "Private note",
    hint: "Only you can see this.",
    multiline: true,
  },
];

export default function OrderEditor({ order, onSaved, onDeleted, onClose }) {
  const [values, setValues] = useState(() =>
    Object.fromEntries(FIELDS.map(({ key }) => [key, order[key] || ""]))
  );
  const [items, setItems] = useState(() =>
    order.itemsSnapshot.map((item) => ({
      ...item,
      qty: String(item.qty),
      price: String(item.priceMinor / 100),
    }))
  );
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState("");

  const editedItems = items.map(({ qty, price }) => ({
    qty: qty.trim() === "" ? NaN : Number(qty),
    priceMinor: price.trim() === "" ? NaN : Math.round(Number(price) * 100),
  }));
  const totalMinor = orderTotalMinor(editedItems);

  function changeItem(index, changes) {
    setItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, ...changes } : item))
    );
  }

  async function run(action, onDone) {
    setIsBusy(true);
    setError("");
    try {
      const result = await action();
      if (result.ok) {
        onDone(result);
        return;
      }
      setError(result.error);
    } catch {
      setError("Something went wrong. Try again.");
    }
    setIsConfirmingDelete(false);
    setIsBusy(false);
  }

  return (
    <Dialog
      onClose={() => {
        if (!isBusy) onClose();
      }}
      className={`${dialogStyles.card} ${styles.editor}`}
      aria-labelledby="order-editor-title"
    >
      <div className={dialogStyles.header}>
        <h2 id="order-editor-title" className={dialogStyles.title}>
          {order.orderCode}
        </h2>
        <button
          type="button"
          className={dialogStyles.closeBtn}
          onClick={onClose}
          disabled={isBusy}
          aria-label="Close order"
        >
          <CloseIcon size={18} />
        </button>
      </div>

      <form
        className={form.form}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          run(
            () => saveOrderAction(order.id, { ...values, items: editedItems }),
            (result) => onSaved(order.id, result.order)
          );
        }}
      >
        {FIELDS.map(({ key, label, hint, multiline, type }) => {
          const Input = multiline ? "textarea" : "input";
          return (
            <div key={key} className={form.field}>
              <label htmlFor={`edit-order-${key}`} className={form.label}>
                {label}
              </label>
              <Input
                id={`edit-order-${key}`}
                type={type}
                className={multiline ? form.textarea : form.input}
                value={values[key]}
                onChange={(event) =>
                  setValues((prev) => ({ ...prev, [key]: event.target.value }))
                }
                disabled={isBusy}
              />
              {hint ? <span className={form.helperText}>{hint}</span> : null}
            </div>
          );
        })}

        {items.map((item, index) => (
          <fieldset key={index} className={styles.editItem} disabled={isBusy}>
            <legend className={form.label}>{itemName(item)}</legend>
            <label className={form.field}>
              <span className={form.helperText}>Quantity (0 removes it)</span>
              <input
                type="number"
                min="0"
                step="1"
                inputMode="numeric"
                className={form.input}
                value={item.qty}
                onChange={(event) =>
                  changeItem(index, { qty: event.target.value })
                }
              />
            </label>
            <label className={form.field}>
              <span className={form.helperText}>Price each ({CURRENCY_SYMBOL})</span>
              <input
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
                className={form.input}
                value={item.price}
                onChange={(event) =>
                  changeItem(index, { price: event.target.value })
                }
              />
            </label>
          </fieldset>
        ))}

        <div className={dialogStyles.totalRow}>
          <span>Total</span>
          <span>
            {Number.isFinite(totalMinor) ? formatMoney(totalMinor) : "—"}
          </span>
        </div>

        {error ? (
          <div className={form.errorWell} role="alert">
            <AlertCircleIcon size={18} />
            <span>{error}</span>
          </div>
        ) : null}

        {isConfirmingDelete && order.stockDeducted ? (
          <span className={form.helperText} role="status">
            Deleting this order puts its items back in stock.
          </span>
        ) : null}

        <div className={styles.editorActions}>
          <button
            type="button"
            className={form.secondaryBtn}
            onClick={() => {
              if (isConfirmingDelete) {
                run(
                  () => deleteOrderAction(order.id),
                  () => onDeleted(order.id)
                );
              } else {
                setIsConfirmingDelete(true);
              }
            }}
            disabled={isBusy}
          >
            <TrashIcon size={16} />
            <span>{isConfirmingDelete ? "Delete for good?" : "Delete"}</span>
          </button>
          <button type="submit" className={form.primaryBtn} disabled={isBusy}>
            <CheckIcon size={18} />
            <span>{isBusy ? "Working..." : "Save order"}</span>
          </button>
        </div>
      </form>
    </Dialog>
  );
}
