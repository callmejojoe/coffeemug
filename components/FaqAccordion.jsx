"use client";

import { useState } from "react";
import { ChevronDownIcon } from "./Icons";
import styles from "./FaqAccordion.module.css";

export default function FaqAccordion({ items }) {
  const [openId, setOpenId] = useState(items[0]?.id || null);

  return (
    <div className={styles.list}>
      {items.map((item) => {
        const isOpen = openId === item.id;
        return (
          <article key={item.id} className={styles.item}>
            <button
              type="button"
              className={styles.trigger}
              aria-expanded={isOpen}
              aria-controls={`faq-panel-${item.id}`}
              onClick={() => setOpenId(isOpen ? null : item.id)}
            >
              <span className={styles.questionGroup}>
                <span
                  className={`${styles.dot} ${isOpen ? styles.dotActive : ""}`}
                  aria-hidden="true"
                />
                <span className={styles.question}>{item.question}</span>
              </span>

              <span
                className={`${styles.chevronChip} ${
                  isOpen ? styles.chevronOpen : ""
                }`}
                aria-hidden="true"
              >
                <ChevronDownIcon size={18} />
              </span>
            </button>

            {isOpen ? (
              <div id={`faq-panel-${item.id}`} className={styles.answerWell}>
                <p className={styles.answer}>{item.answer}</p>
              </div>
            ) : null}
          </article>
        );
      })}
    </div>
  );
}
