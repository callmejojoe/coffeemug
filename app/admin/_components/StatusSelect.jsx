import Select from "@/components/Select";
import { PRODUCT_STATUSES } from "@/lib/constants";
import styles from "./OrdersManager.module.css";

const LABELS = { draft: "Draft", available: "Available", sold: "Sold" };
const OPTIONS = PRODUCT_STATUSES.map((id) => ({ id, label: LABELS[id] }));

export default function StatusSelect({ status, ...rest }) {
  return (
    <Select variant="pill" options={OPTIONS} value={status} {...rest}>
      <span
        className={`${styles.statusDot} ${
          status === "available" ? styles.statusDotActive : ""
        }`}
        aria-hidden="true"
      />
    </Select>
  );
}
