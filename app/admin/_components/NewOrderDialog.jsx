"use client";

import { useState } from "react";
import Dialog from "@/components/Dialog";
import {
  AlertCircleIcon,
  CheckIcon,
  CloseIcon,
  PlusIcon,
  TrashIcon,
} from "@/components/Icons";
import {
  MANUAL_CHANNELS,
  MAX_CART_ITEMS,
  ORDER_CHANNELS,
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  PAID_ORDER_STATUSES,
  isUnlimitedStock,
} from "@/lib/constants";
import { formatMoney } from "@/lib/money";
import { orderTotalMinor } from "@/lib/order-items";
import { findChoice } from "@/lib/variants";
import { createOrderAction } from "../orders/actions";
import {
  CustomerFields,
  QtyPriceFields,
  readCustomerFields,
  readQtyPrice,
} from "./OrderFields";
import dialogStyles from "@/components/OrderDialog.module.css";
import form from "./ProductFormEditor.module.css";
import styles from "./OrdersManager.module.css";

const NEW_STATUSES = ORDER_STATUSES.filter((status) => status !== "cancelled");
const STATUS_NOTES = { draft: "draft", sold: "marked sold" };

let lastKey = 0;
function emptyItem() {
  lastKey += 1;
  return { key: lastKey, productId: "", variantId: "", qty: "1", price: "" };
}

function stockNote(stock) {
  return isUnlimitedStock(stock) ? "" : ` (${stock} left)`;
}

// listings: every listing, to choose from. onCreated gets the order's code.
// onFailed runs when the server turned the order down, so that the caller can
// load what is in stock now.
export default function NewOrderDialog({
  listings,
  onCreated,
  onFailed,
  onClose,
}) {
  // Lets the server notice when the same form is sent twice.
  const [formId] = useState(() => `${Date.now()}-${Math.random()}`);
  const [source, setSource] = useState({ channel: "walk-in", status: "paid" });
  const [customer, setCustomer] = useState(() => readCustomerFields());
  const [items, setItems] = useState(() => [emptyItem()]);
  const [isBusy, setIsBusy] = useState(false);
  const [isConfirmingClose, setIsConfirmingClose] = useState(false);
  const [error, setError] = useState("");

  const byId = new Map(listings.map((listing) => [listing.id, listing]));
  const typedItems = items.map(({ productId, variantId, ...item }) => ({
    productId: Number(productId),
    variantId,
    ...readQtyPrice(item),
  }));
  const totalMinor = orderTotalMinor(typedItems);
  const hasInput =
    items.length > 1 ||
    items.some((item) => item.productId) ||
    Object.values(customer).some((value) => value.trim());

  function changeItem(key, changes) {
    setItems((prev) =>
      prev.map((item) => (item.key === key ? { ...item, ...changes } : item))
    );
  }

  // Fills in the usual price, which can then be changed.
  function choose(key, productId, variantId = "") {
    const choice = findChoice(byId.get(Number(productId)), variantId);
    changeItem(key, {
      productId,
      variantId,
      price: choice ? String(choice.priceMinor / 100) : "",
    });
  }

  function requestClose() {
    if (isBusy) return;
    if (hasInput) setIsConfirmingClose(true);
    else onClose();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setIsBusy(true);
    setError("");
    try {
      const result = await createOrderAction({
        formId,
        ...source,
        ...customer,
        items: typedItems,
      });
      if (result.ok) {
        onCreated(result.orderCode);
        return;
      }
      setError(result.error);
      onFailed();
    } catch {
      setError(
        "Could not reach the store. Try again, the order won't be saved twice."
      );
    }
    setIsBusy(false);
  }

  return (
    <Dialog
      onClose={requestClose}
      className={`${dialogStyles.card} ${styles.editor}`}
      aria-labelledby="new-order-title"
    >
      <div className={dialogStyles.header}>
        <h2 id="new-order-title" className={dialogStyles.title}>
          New order
        </h2>
        <button
          type="button"
          className={dialogStyles.closeBtn}
          onClick={requestClose}
          disabled={isBusy}
          aria-label="Close new order"
        >
          <CloseIcon size={18} />
        </button>
      </div>

      <form className={form.form} noValidate onSubmit={handleSubmit}>
        <div className={styles.editItem}>
          <label className={form.field}>
            <span className={form.label}>Source</span>
            <select
              className={`${form.input} ${styles.select}`}
              value={source.channel}
              onChange={(event) =>
                setSource((prev) => ({ ...prev, channel: event.target.value }))
              }
              disabled={isBusy}
            >
              {MANUAL_CHANNELS.map((channel) => (
                <option key={channel} value={channel}>
                  {ORDER_CHANNELS[channel]}
                </option>
              ))}
            </select>
          </label>
          <label className={form.field}>
            <span className={form.label}>Status</span>
            <select
              className={`${form.input} ${styles.select}`}
              value={source.status}
              onChange={(event) =>
                setSource((prev) => ({ ...prev, status: event.target.value }))
              }
              disabled={isBusy}
            >
              {NEW_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {ORDER_STATUS_LABELS[status]}
                </option>
              ))}
            </select>
          </label>
        </div>
        <span className={form.helperText}>
          {PAID_ORDER_STATUSES.includes(source.status)
            ? "Its items come out of stock now."
            : "Its items stay in stock until you mark it paid or delivered."}
        </span>

        {items.map((item, index) => {
          const listing = byId.get(Number(item.productId));
          const variants = listing?.variants || [];
          return (
            <fieldset key={item.key} className={styles.newItem} disabled={isBusy}>
              <legend className={form.label}>Item {index + 1}</legend>
              <div className={styles.newItemRow}>
                <select
                  className={`${form.input} ${styles.select}`}
                  aria-label="Listing"
                  value={listing ? item.productId : ""}
                  onChange={(event) => choose(item.key, event.target.value)}
                >
                  <option value="">Choose a listing</option>
                  {listings.map(({ id, title, status, stock }) => (
                    <option key={id} value={id}>
                      {title}
                      {STATUS_NOTES[status] ? `, ${STATUS_NOTES[status]}` : ""}
                      {stockNote(stock)}
                    </option>
                  ))}
                </select>
                {items.length > 1 ? (
                  <button
                    type="button"
                    className={form.iconBtn}
                    onClick={() =>
                      setItems((prev) =>
                        prev.filter(({ key }) => key !== item.key)
                      )
                    }
                    aria-label={`Remove item ${index + 1}`}
                  >
                    <TrashIcon size={16} />
                  </button>
                ) : null}
              </div>
              {variants.length > 0 ? (
                <select
                  className={`${form.input} ${styles.select}`}
                  aria-label="Option"
                  value={item.variantId}
                  onChange={(event) =>
                    choose(item.key, item.productId, event.target.value)
                  }
                >
                  <option value="">Choose an option</option>
                  {variants.map(({ id, name, stock }) => (
                    <option key={id} value={id}>
                      {name}
                      {stockNote(stock)}
                    </option>
                  ))}
                </select>
              ) : null}
              <div className={styles.editItem}>
                <QtyPriceFields
                  item={item}
                  onChange={(changes) => changeItem(item.key, changes)}
                  qtyLabel="Quantity"
                  minQty="1"
                />
              </div>
            </fieldset>
          );
        })}

        <button
          type="button"
          className={`${form.smallBtn} ${styles.addItemBtn}`}
          onClick={() => setItems((prev) => [...prev, emptyItem()])}
          disabled={isBusy || items.length >= MAX_CART_ITEMS}
        >
          <PlusIcon size={16} />
          <span>Add item</span>
        </button>

        <CustomerFields
          values={customer}
          onChange={setCustomer}
          disabled={isBusy}
        />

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

        <button type="submit" className={form.primaryBtn} disabled={isBusy}>
          <CheckIcon size={18} />
          <span>{isBusy ? "Saving..." : "Create order"}</span>
        </button>
      </form>

      {isConfirmingClose ? (
        <Dialog
          onClose={() => setIsConfirmingClose(false)}
          className={form.confirmCard}
          role="alertdialog"
          aria-labelledby="discard-order-title"
        >
          <h3 id="discard-order-title" className={form.confirmTitle}>
            Discard this order?
          </h3>
          <p className={form.confirmText}>
            It hasn&apos;t been saved. Closing now loses what you entered.
          </p>
          <div className={form.confirmActions}>
            <button
              type="button"
              className={form.secondaryBtn}
              onClick={() => setIsConfirmingClose(false)}
            >
              Keep editing
            </button>
            <button type="button" className={form.primaryBtn} onClick={onClose}>
              Discard
            </button>
          </div>
        </Dialog>
      ) : null}
    </Dialog>
  );
}
