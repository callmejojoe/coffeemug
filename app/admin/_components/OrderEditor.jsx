"use client";

import { useState } from "react";
import Dialog from "@/components/Dialog";
import {
  AlertCircleIcon,
  CheckIcon,
  CloseIcon,
  TrashIcon,
} from "@/components/Icons";
import { formatMoney } from "@/lib/money";
import { orderTotalMinor } from "@/lib/order-items";
import { itemName } from "@/lib/variants";
import { deleteOrderAction, saveOrderAction } from "../orders/actions";
import {
  CustomerFields,
  QtyPriceFields,
  readCustomerFields,
  readQtyPrice,
} from "./OrderFields";
import dialogStyles from "@/components/OrderDialog.module.css";
import form from "./ProductFormEditor.module.css";
import styles from "./OrdersManager.module.css";

export default function OrderEditor({ order, onSaved, onDeleted, onClose }) {
  const [values, setValues] = useState(() => readCustomerFields(order));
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

  const editedItems = items.map(readQtyPrice);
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
        <CustomerFields values={values} onChange={setValues} disabled={isBusy} />

        {items.map((item, index) => (
          <fieldset key={index} className={styles.editItem} disabled={isBusy}>
            <legend className={form.label}>{itemName(item)}</legend>
            <QtyPriceFields
              item={item}
              onChange={(changes) => changeItem(index, changes)}
              qtyLabel="Quantity (0 removes it)"
              minQty="0"
            />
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
