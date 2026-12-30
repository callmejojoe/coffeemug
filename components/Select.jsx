"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDownIcon } from "./Icons";
import styles from "./Select.module.css";

// Stands in for a <select>, whose open list is drawn by the operating system
// and can't be styled. options: [{ id, label }]. variant is "raised" for a
// control on its own, "field" inside a form, or "pill" for a small status.
export default function Select({
  label,
  options,
  value,
  onChange,
  variant = "raised",
  className = "",
  disabled,
  children, // shown before the chosen label, such as a status dot
  ...rest
}) {
  const [isOpen, setIsOpen] = useState(false);
  const buttonRef = useRef(null);
  const listRef = useRef(null);
  const selected = options.find((option) => option.id === value) || options[0];

  useEffect(() => {
    if (!isOpen) return;
    const list = listRef.current;
    list.scrollIntoView({ block: "nearest" });
    (list.querySelector('[aria-selected="true"]') || list.firstChild)?.focus();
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
      event.preventDefault();
      event.stopPropagation(); // not for a dialog around the list
      close();
      return;
    }

    const items = [...listRef.current.children];
    const current = items.indexOf(document.activeElement);
    let target = {
      ArrowDown: Math.min(current + 1, items.length - 1),
      ArrowUp: Math.max(current - 1, 0),
      Home: 0,
      End: items.length - 1,
    }[event.key];

    // Typing a letter goes to the next option that starts with it.
    if (target === undefined && /^\S$/.test(event.key)) {
      const letter = event.key.toLowerCase();
      const order = [...items.keys()].map(
        (i) => (current + 1 + i) % items.length
      );
      target = order.find((i) =>
        items[i].textContent.trim().toLowerCase().startsWith(letter)
      );
    }

    if (target === undefined) return;
    event.preventDefault();
    items[target].focus();
  }

  return (
    <div
      className={`${styles.wrap} ${styles[variant]} ${className}`}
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
        disabled={disabled}
        onClick={(event) => {
          // Safari doesn't focus a clicked button, and onBlur relies on focus.
          event.currentTarget.focus();
          setIsOpen((prev) => !prev);
        }}
        onKeyDown={handleButtonKeyDown}
        {...rest}
      >
        {children}
        <span className={styles.value}>{selected.label}</span>
        <ChevronDownIcon size={variant === "pill" ? 16 : 20} />
      </button>

      {isOpen && !disabled ? (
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
