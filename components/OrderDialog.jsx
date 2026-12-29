"use client";

import { useState } from "react";
import { cartTotalMinor } from "@/lib/cart-items";
import { formatMoney } from "@/lib/money";
import { parseCustomer } from "@/lib/order-items";
import { readCustomer, saveCustomer } from "@/lib/order-memory";
import { useOrder } from "@/lib/use-order";
import BotCheck, { isBotCheckOn } from "./BotCheck";
import Dialog from "./Dialog";
import { CloseIcon, MessageCircleIcon } from "./Icons";
import OrderNotice from "./OrderNotice";
import styles from "./OrderDialog.module.css";

const FIELDS = [
  { key: "name", label: "Your name", autoComplete: "name" },
  { key: "phone", label: "Phone number", type: "tel", autoComplete: "tel" },
  { key: "note", label: "Delivery note (optional)", multiline: true },
];

// Asks who is ordering, saves the order, and opens WhatsApp.
// items: [{ slug, title, priceMinor, qty }]. onFailed runs when the store
// turned the order down, so the caller can check what is still available.
export default function OrderDialog({ items, onPlaced, onFailed, onClose }) {
  const [customer, setCustomer] = useState(() => ({
    name: "",
    phone: "",
    note: "",
    ...readCustomer(),
  }));
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [shownTotal, setShownTotal] = useState(() => cartTotalMinor(items));
  const [previousTotal, setPreviousTotal] = useState(null);
  const [botToken, setBotToken] = useState("");
  const [botError, setBotError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const { isOrdering, placeOrder } = useOrder();

  const count = items.reduce((sum, item) => sum + item.qty, 0);

  async function handleSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const parsed = parseCustomer(customer);
    setFieldErrors(parsed.errors);
    setError("");
    if (!parsed.isValid) {
      form.elements[Object.keys(parsed.errors)[0]].focus();
      return;
    }

    const { name, phone } = parsed.customer;
    saveCustomer({ name, phone });

    const result = await placeOrder({
      items,
      customer: parsed.customer,
      totalMinor: shownTotal,
      botToken,
      onSaved: onPlaced,
    });
    if (result.order) return;

    setBotToken("");
    setAttempt((prev) => prev + 1);
    if (result.code === "total_changed") {
      setPreviousTotal(shownTotal);
      setShownTotal(result.totalMinor);
    } else {
      setError(result.error);
    }
    onFailed?.();
  }

  return (
    <Dialog
      onClose={() => {
        if (!isOrdering) onClose();
      }}
      className={styles.card}
      aria-labelledby="order-dialog-title"
    >
      <div className={styles.header}>
        <h2 id="order-dialog-title" className={styles.title}>
          Your details
        </h2>
        <button
          type="button"
          className={styles.closeBtn}
          onClick={onClose}
          disabled={isOrdering}
          aria-label="Close"
        >
          <CloseIcon size={18} />
        </button>
      </div>

      <p className={styles.hint}>
        So the store can follow up on your order. WhatsApp opens next with the
        message ready to send.{" "}
        {/* A new tab, so that nothing typed here is lost. */}
        <a
          href="/privacy"
          target="_blank"
          rel="noopener"
          className={styles.hintLink}
        >
          How we use your details
        </a>
      </p>

      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        {FIELDS.map(({ key, label, multiline, ...input }) => {
          const Input = multiline ? "textarea" : "input";
          return (
            <div key={key} className={styles.field}>
              <label htmlFor={`order-${key}`} className={styles.label}>
                {label}
              </label>
              <Input
                {...input}
                id={`order-${key}`}
                name={key}
                className={multiline ? styles.textarea : styles.input}
                value={customer[key]}
                onChange={(event) => {
                  setCustomer((prev) => ({
                    ...prev,
                    [key]: event.target.value,
                  }));
                  setFieldErrors((prev) => ({ ...prev, [key]: undefined }));
                }}
                aria-invalid={Boolean(fieldErrors[key])}
                aria-describedby={
                  fieldErrors[key] ? `order-${key}-error` : undefined
                }
                disabled={isOrdering}
              />
              {fieldErrors[key] ? (
                <span id={`order-${key}-error`} className={styles.fieldError}>
                  {fieldErrors[key]}
                </span>
              ) : null}
            </div>
          );
        })}

        <div className={styles.totalRow}>
          <span>
            Total for {count} {count === 1 ? "item" : "items"}
          </span>
          <span>{formatMoney(shownTotal)}</span>
        </div>

        <BotCheck
          key={attempt}
          onToken={(token) => {
            setBotToken(token);
            if (token) setBotError("");
          }}
          onError={() =>
            setBotError(
              "The bot check could not load. Check your connection or ad blocker, then close this window and try again."
            )
          }
        />

        {previousTotal !== null ? (
          <OrderNotice
            error={`Prices changed while you were shopping. Your total went from ${formatMoney(
              previousTotal
            )} to ${formatMoney(shownTotal)}. Order again to accept it.`}
          />
        ) : null}
        <OrderNotice error={error} />
        <OrderNotice error={botError} />

        <button
          type="submit"
          className={styles.primaryBtn}
          disabled={isOrdering || (isBotCheckOn && !botToken)}
        >
          {isOrdering ? (
            <span className={styles.spinner} aria-hidden="true" />
          ) : (
            <MessageCircleIcon size={18} />
          )}
          <span>
            {isOrdering
              ? "Saving order..."
              : `Order for ${formatMoney(shownTotal)}`}
          </span>
        </button>
      </form>
    </Dialog>
  );
}
