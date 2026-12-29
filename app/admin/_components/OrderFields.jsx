import { CURRENCY_SYMBOL } from "@/lib/money";
import form from "./ProductFormEditor.module.css";

// The parts that entering an order by hand and editing one have in common.
const CUSTOMER_FIELDS = [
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

export function readCustomerFields(order) {
  return Object.fromEntries(
    CUSTOMER_FIELDS.map(({ key }) => [key, order?.[key] || ""])
  );
}

export function CustomerFields({ values, onChange, disabled }) {
  return CUSTOMER_FIELDS.map(({ key, label, hint, multiline, type }) => {
    const Input = multiline ? "textarea" : "input";
    return (
      <div key={key} className={form.field}>
        <label htmlFor={`order-field-${key}`} className={form.label}>
          {label}
        </label>
        <Input
          id={`order-field-${key}`}
          type={type}
          className={multiline ? form.textarea : form.input}
          value={values[key]}
          onChange={(event) =>
            onChange({ ...values, [key]: event.target.value })
          }
          disabled={disabled}
        />
        {hint ? <span className={form.helperText}>{hint}</span> : null}
      </div>
    );
  });
}

// item: { qty, price }, as typed. onChange gets the one that changed.
export function QtyPriceFields({ item, onChange, qtyLabel, minQty }) {
  return (
    <>
      <label className={form.field}>
        <span className={form.helperText}>{qtyLabel}</span>
        <input
          type="number"
          min={minQty}
          step="1"
          inputMode="numeric"
          className={form.input}
          value={item.qty}
          onChange={(event) => onChange({ qty: event.target.value })}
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
          onChange={(event) => onChange({ price: event.target.value })}
        />
      </label>
    </>
  );
}

// What was typed, as numbers. Anything blank becomes NaN, which the server
// turns down.
export function readQtyPrice({ qty, price }) {
  return {
    qty: qty.trim() === "" ? NaN : Number(qty),
    priceMinor: price.trim() === "" ? NaN : Math.round(Number(price) * 100),
  };
}
