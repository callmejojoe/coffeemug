import { GripIcon } from "@/components/Icons";
import styles from "./DragHandle.module.css";

// Hidden from screen readers and the keyboard, which have the move buttons.
export default function DragHandle(props) {
  return (
    <span
      className={styles.handle}
      data-tooltip="Drag to reorder"
      aria-hidden="true"
      {...props}
    >
      <GripIcon size={18} />
    </span>
  );
}
