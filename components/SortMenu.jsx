"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDownIcon } from "./Icons";
import styles from "./SortMenu.module.css";

// Stands in for a <select>, whose open list is drawn by the operating system
// and can't be styled. options: [{ id, label }]
export default function SortMenu({ label, options, value, onChange }) {
  const [isOpen, setIsOpen] = useState(false);
  const buttonRef = useRef(null);
  const listRef = useRef(null);
  const selected = options.find((option) => option.id === value);

  useEffect(() => {
    if (isOpen) listRef.current.querySelector('[aria-selected="true"]').focus();
  }, [isOpen]);

  function close() {
    setIsOpen(false);
    buttonRef.current.focus();
  }

  function handleButtonKeyDown(event) {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    setIsOpen(true);
  }

  function handleListKeyDown(event) {
    if (event.key === "Escape") {
      close();
      return;
    }

    const items = [...listRef.current.children];
    const current = items.indexOf(document.activeElement);
    const target = {
      ArrowDown: Math.min(current + 1, items.length - 1),
      ArrowUp: Math.max(current - 1, 0),
      Home: 0,
      End: items.length - 1,
    }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    items[target].focus();
  }

  return (
    <div
      className={styles.wrap}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setIsOpen(false);
        }
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        className={styles.trigger}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={`${label}: ${selected.label}`}
        onClick={(event) => {
          // Safari doesn't focus a clicked button, and onBlur relies on focus.
          event.currentTarget.focus();
          setIsOpen((prev) => !prev);
        }}
        onKeyDown={handleButtonKeyDown}
      >
        <span>{selected.label}</span>
        <ChevronDownIcon size={20} />
      </button>

      {isOpen ? (
        <div
          ref={listRef}
          role="listbox"
          aria-label={label}
          tabIndex={-1}
          className={styles.list}
          onKeyDown={handleListKeyDown}
        >
          {options.map((option) => (
            <button
              key={option.id}
              type="button"
              role="option"
              aria-selected={option.id === value}
              tabIndex={-1}
              className={styles.option}
              onClick={() => {
                onChange(option.id);
                close();
              }}
            >
              <span className={styles.dot} aria-hidden="true" />
              <span>{option.label}</span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
