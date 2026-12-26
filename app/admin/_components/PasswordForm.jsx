"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { AlertCircleIcon, CheckIcon } from "@/components/Icons";
import { authClient } from "@/lib/auth-client";
import { MIN_PASSWORD_LENGTH } from "@/lib/constants";
import { focusFirstError } from "@/lib/focus-first-error";
import { showToast } from "@/lib/toast";
import { Field, Section } from "./SettingsFields";
import formStyles from "./ProductFormEditor.module.css";
import styles from "./SettingsForm.module.css";

const EMPTY = { current: "", next: "", repeat: "" };

const FIELDS = [
  {
    id: "current",
    label: "Current password",
    autoComplete: "current-password",
  },
  {
    id: "next",
    label: "New password",
    autoComplete: "new-password",
    hint: `At least ${MIN_PASSWORD_LENGTH} characters.`,
  },
  { id: "repeat", label: "New password again", autoComplete: "new-password" },
];

// Separate from the settings form, so saving one never touches the other.
export default function PasswordForm() {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const formRef = useRef(null);

  function showErrors(nextErrors, message = "") {
    flushSync(() => {
      setIsSaving(false); // fields can't take focus while disabled
      setErrors(nextErrors);
      setFormError(message);
    });
    focusFirstError(formRef.current);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSaving) return;

    const found = {};
    if (!form.current) found.current = "Enter your current password.";
    if (form.next.length < MIN_PASSWORD_LENGTH) {
      found.next = `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
    }
    if (form.repeat !== form.next) found.repeat = "The two don't match.";
    if (Object.keys(found).length > 0) {
      showErrors(found);
      return;
    }

    setErrors({});
    setFormError("");
    setIsSaving(true);
    try {
      const { error } = await authClient.changePassword({
        currentPassword: form.current,
        newPassword: form.next,
        revokeOtherSessions: true,
      });
      if (error?.code === "INVALID_PASSWORD") {
        showErrors({ current: "That isn't your current password." });
        return;
      }
      if (error) {
        setFormError(error.message || "Could not change the password.");
        return;
      }
      setForm(EMPTY);
      showToast("Password changed. Other devices have been signed out.");
    } catch {
      setFormError("Could not change the password. Try again.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate>
      <Section
        title="Password"
        hint="Changing it signs you out everywhere except here."
      >
        {FIELDS.map(({ id, ...field }) => (
          <Field
            key={id}
            {...field}
            id={`password-${id}`}
            type="password"
            value={form[id]}
            onChange={(value) => {
              setForm((prev) => ({ ...prev, [id]: value }));
              setErrors((prev) => ({ ...prev, [id]: undefined }));
            }}
            error={errors[id]}
            disabled={isSaving}
          />
        ))}

        {formError ? (
          <span className={styles.saveNote} role="alert">
            <AlertCircleIcon size={18} />
            <span>{formError}</span>
          </span>
        ) : null}

        <div className={styles.actions}>
          <button
            type="submit"
            className={formStyles.secondaryBtn}
            disabled={isSaving}
          >
            {isSaving ? (
              <span className={formStyles.spinner} aria-hidden="true" />
            ) : (
              <CheckIcon size={18} />
            )}
            <span>{isSaving ? "Changing..." : "Change password"}</span>
          </button>
        </div>
      </Section>
    </form>
  );
}
