"use client";

import { useState } from "react";
import Dialog from "@/components/Dialog";
import Select from "@/components/Select";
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
const CHANNEL_OPTIONS = MANUAL_CHANNELS.map((id) => ({
  id,
  label: ORDER_CHANNELS[id],
}));
const STATUS_OPTIONS = NEW_STATUSES.map((id) => ({
  id,
  label: ORDER_STATUS_LABELS[id],
}));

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
  // Select compares ids as they are, and a chosen listing is kept as text.
  const listingOptions = [
    { id: "", label: "Choose a listing" },
    ...listings.map(({ id, title, status, stock }) => ({
      id: String(id),
      label: `${title}${
        STATUS_NOTES[status] ? `, ${STATUS_NOTES[status]}` : ""
      }${stockNote(stock)}`,
    })),
  ];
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
          <div className={form.field}>
            <span className={form.label}>Source</span>
            <Select
              variant="field"
              label="Source"
              options={CHANNEL_OPTIONS}
              value={source.channel}
              onChange={(channel) =>
                setSource((prev) => ({ ...prev, channel }))
              }
              disabled={isBusy}
            />
          </div>
          <div className={form.field}>
            <span className={form.label}>Status</span>
            <Select
              variant="field"
              label="Status"
              options={STATUS_OPTIONS}
              value={source.status}
              onChange={(status) => setSource((prev) => ({ ...prev, status }))}
              disabled={isBusy}
            />
          </div>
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
                <Select
                  variant="field"
                  className={styles.listingSelect}
                  label="Listing"
                  options={listingOptions}
                  value={listing ? item.productId : ""}
                  onChange={(productId) => choose(item.key, productId)}
                  disabled={isBusy}
                />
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
                <Select
                  variant="field"
                  label="Option"
                  options={[
                    { id: "", label: "Choose an option" },
                    ...variants.map(({ id, name, stock }) => ({
                      id,
                      label: `${name}${stockNote(stock)}`,
                    })),
                  ]}
                  value={item.variantId}
                  onChange={(variantId) =>
                    choose(item.key, item.productId, variantId)
                  }
                  disabled={isBusy}
                />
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
