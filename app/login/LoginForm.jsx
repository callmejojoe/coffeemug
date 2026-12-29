"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircleIcon } from "@/components/Icons";
import BrandName from "@/components/BrandName";
import { useSettings } from "@/components/SettingsProvider";
import StoreLogo from "@/components/StoreLogo";
import { authClient } from "@/lib/auth-client";
import styles from "./page.module.css";

function describeError(error, retryAfter) {
  if (error.status === 429) {
    const minutes = Math.ceil(retryAfter / 60);
    const wait = minutes > 1 ? `${minutes} minutes` : "a minute";
    return `Too many tries. Wait ${wait}, then try again.`;
  }
  if (error.status >= 500) {
    return "Could not sign in right now. Please try again.";
  }
  return error.message || "Invalid email or password.";
}

export default function LoginForm() {
  const router = useRouter();
  const { storeName } = useSettings();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSubmitting) return;

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMessage("Enter your email and password.");
      return;
    }

    setErrorMessage("");
    setIsSubmitting(true);

    try {
      let retryAfter = 0; // seconds
      const { error } = await authClient.signIn.email(
        { email: trimmedEmail, password },
        {
          onError: ({ response }) => {
            retryAfter = Number(response.headers.get("X-Retry-After")) || 0;
          },
        }
      );

      if (error) {
        setErrorMessage(describeError(error, retryAfter));
        setIsSubmitting(false);
        return;
      }

      router.replace("/admin");
      router.refresh();
    } catch {
      setErrorMessage("Could not sign in right now. Please try again.");
      setIsSubmitting(false);
    }
  }

  return (
    <section className={styles.card} aria-labelledby="login-title">
      <div className={styles.avatar} aria-hidden="true">
        <StoreLogo iconSize={28} />
      </div>

      <div className={styles.headerCopy}>
        <span className={styles.eyebrow}>
          <span className={styles.accentDot} aria-hidden="true" />
          <span>Admin Studio</span>
        </span>
        <h1 id="login-title" className={styles.title}>
          <BrandName name={storeName} /> Sign In
        </h1>
        <p className={styles.subtitle}>
          Log in to manage listings, orders, and store settings.
        </p>
      </div>

      {errorMessage ? (
        <div className={styles.errorWell} role="alert" aria-live="polite">
          <AlertCircleIcon size={18} />
          <span>{errorMessage}</span>
        </div>
      ) : null}

      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        <div className={styles.field}>
          <label htmlFor="login-email" className={styles.label}>
            Email
          </label>
          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            className={styles.input}
            placeholder="you@example.com"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              if (errorMessage) setErrorMessage("");
            }}
            disabled={isSubmitting}
            required
          />
        </div>

        <div className={styles.field}>
          <label htmlFor="login-password" className={styles.label}>
            Password
          </label>
          <input
            id="login-password"
            name="password"
            type="password"
            autoComplete="current-password"
            className={styles.input}
            placeholder="Enter your password"
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              if (errorMessage) setErrorMessage("");
            }}
            disabled={isSubmitting}
            required
          />
        </div>

        <button
          type="submit"
          className={styles.primaryBtn}
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <>
              <span className={styles.spinner} aria-hidden="true" />
              <span>Logging in...</span>
            </>
          ) : (
            <span>Log in</span>
          )}
        </button>
      </form>

      <div className={styles.footerLinks}>
        <Link href="/" className={styles.backLink}>
          Back to storefront
        </Link>
      </div>
    </section>
  );
}
