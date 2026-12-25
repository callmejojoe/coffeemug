"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ExternalLinkIcon,
  LogOutIcon,
  MugIcon,
  PlusIcon,
} from "@/components/Icons";
import { authClient } from "@/lib/auth-client";
import styles from "./AdminNavbar.module.css";

export default function AdminNavbar({ onAdd, onLogoutError }) {
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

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
            <MugIcon size={22} />
          </span>
          <span className={styles.brandText}>
            <span className={styles.brandName}>
              <span className={styles.brandOutline}>Coffee</span>Mug
            </span>
            <span className={styles.brandSub}>Admin Studio · by Coffeex86</span>
          </span>
        </Link>

        <div className={styles.navActions}>
          <Link href="/" className={styles.navLink}>
            <span>Storefront</span>
            <ExternalLinkIcon size={14} />
          </Link>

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

          <button
            type="button"
            className={styles.addBtn}
            onClick={onAdd}
          >
            <PlusIcon size={18} />
            <span>Add</span>
          </button>
        </div>
      </nav>
    </header>
  );
}
