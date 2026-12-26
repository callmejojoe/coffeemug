import { PRODUCT_STATUSES } from "@/lib/constants";
import styles from "./OrdersManager.module.css";

const LABELS = { draft: "Draft", available: "Available", sold: "Sold" };

export default function StatusSelect({ status, onChange, ...rest }) {
  return (
    <label className={styles.statusField}>
      <span
        className={`${styles.statusDot} ${
          status === "available" ? styles.statusDotActive : ""
        }`}
        aria-hidden="true"
      />
      <select
        className={styles.statusSelect}
        value={status}
        onChange={(event) => onChange(event.target.value)}
        {...rest}
      >
        {PRODUCT_STATUSES.map((value) => (
          <option key={value} value={value}>
            {LABELS[value]}
          </option>
        ))}
      </select>
    </label>
  );
}
