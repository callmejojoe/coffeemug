import { formatMoney } from "@/lib/money";
import { AlertCircleIcon, CheckIcon, MessageCircleIcon } from "./Icons";
import styles from "./OrderNotice.module.css";

// Shows an error, or a saved order. Pass onRestore or onDismiss to offer them.
export default function OrderNotice({ error, order, onRestore, onDismiss }) {
  if (error) {
    return (
      <div className={styles.well} role="alert">
        <AlertCircleIcon size={18} />
        <span>{error}</span>
      </div>
    );
  }

  if (!order) return null;

  return (
    <div className={styles.well} role="status">
      <CheckIcon size={18} />
      <div className={styles.copy}>
        <span className={styles.title}>Order {order.orderCode} saved</span>
        <span>
          Total {formatMoney(order.totalMinor)}. Send the WhatsApp message to
          confirm it.
        </span>
      </div>
      <div className={styles.actions}>
        <a
          href={order.whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.link}
        >
          <MessageCircleIcon size={16} />
          <span>Open WhatsApp again</span>
        </a>
        {onRestore ? (
          <button type="button" className={styles.link} onClick={onRestore}>
            Restore cart
          </button>
        ) : null}
        {onDismiss ? (
          <button type="button" className={styles.link} onClick={onDismiss}>
            Dismiss
          </button>
        ) : null}
      </div>
    </div>
  );
}
