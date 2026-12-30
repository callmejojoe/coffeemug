"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ExternalLinkIcon,
  LogOutIcon,
  PlusIcon,
} from "@/components/Icons";
import BrandName from "@/components/BrandName";
import { useSettings } from "@/components/SettingsProvider";
import StoreLogo from "@/components/StoreLogo";
import ThemeToggle from "@/components/ThemeToggle";
import { authClient } from "@/lib/auth-client";
import styles from "./AdminNavbar.module.css";

const SECTIONS = [
  { id: "listings", label: "Listings", href: "/admin" },
  { id: "orders", label: "Orders", href: "/admin/orders" },
  { id: "analytics", label: "Analytics", href: "/admin/analytics" },
  { id: "settings", label: "Settings", href: "/admin/settings" },
];

export default function AdminNavbar({ active, onAdd, onLogoutError }) {
  const { storeName } = useSettings();
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const activeTab = useRef(null);

  // The tabs scroll sideways when they don't fit, as on very narrow phones.
  useEffect(() => {
    activeTab.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, []);

  async function handleLogout() {
    if (isLoggingOut) return;
    setIsLoggingOut(true);

    try {
      const { error } = await authClient.signOut();
      if (error) {
        onLogoutError?.(error.message || "Could not sign out.");
        setIsLoggingOut(false);
        return;
      }
      router.replace("/login");
      router.refresh();
    } catch {
      onLogoutError?.("Unexpected error while signing out.");
      setIsLoggingOut(false);
    }
  }

  return (
    <header className={styles.wrapper}>
      <nav className={styles.bar} aria-label="Admin navigation">
        <Link href="/" className={styles.brandLink}>
          <span className={styles.avatar} aria-hidden="true">
            <StoreLogo />
          </span>
          <span className={styles.brandText}>
            <span className={styles.brandName}>
              <BrandName name={storeName} />
            </span>
            <span className={styles.brandSub}>Admin Studio</span>
          </span>
        </Link>

        <div className={styles.navActions}>
          <Link href="/" className={styles.navLink}>
            <span>Storefront</span>
            <ExternalLinkIcon size={14} />
          </Link>

          <ThemeToggle />

          <button
            type="button"
            className={styles.logoutBtn}
            onClick={handleLogout}
            disabled={isLoggingOut}
          >
            {isLoggingOut ? (
              <span className={styles.spinner} aria-hidden="true" />
            ) : (
              <LogOutIcon size={16} />
            )}
            <span>{isLoggingOut ? "Signing out..." : "Log out"}</span>
          </button>

          {onAdd ? (
            <button type="button" className={styles.addBtn} onClick={onAdd}>
              <PlusIcon size={18} />
              <span>Add</span>
            </button>
          ) : null}
        </div>
      </nav>

      <nav className={styles.sections} aria-label="Admin sections">
        {SECTIONS.map((section) => (
          <Link
            key={section.id}
            ref={active === section.id ? activeTab : undefined}
            href={section.href}
            className={`${styles.sectionLink} ${
              active === section.id ? styles.sectionLinkActive : ""
            }`}
            aria-current={active === section.id ? "page" : undefined}
          >
            {section.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
