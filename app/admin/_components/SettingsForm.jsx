"use client";

import { useEffect, useState } from "react";
import BackToTop from "@/components/BackToTop";
import Footer from "@/components/Footer";
import {
  AlertCircleIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  PlusIcon,
  TrashIcon,
} from "@/components/Icons";
import ProductImage from "@/components/ProductImage";
import { MAX_SLIDES, SOCIAL_PLATFORMS } from "@/lib/constants";
import { isValidImageUrl, isVideoUrl } from "@/lib/images";
import { saveSettingsAction } from "../settings/actions";
import AdminNavbar from "./AdminNavbar";
import MediaUploadButton from "./MediaUploadButton";
import shared from "./AdminDashboard.module.css";
import formStyles from "./ProductFormEditor.module.css";
import styles from "./SettingsForm.module.css";

const EMPTY_SLIDE = { url: "", alt: "", label: "", caption: "" };

function Field({ id, label, value, onChange, error, hint, multiline, ...rest }) {
  const Input = multiline ? "textarea" : "input";
  const note = error || hint;
  return (
    <div className={formStyles.field}>
      <label htmlFor={`settings-${id}`} className={formStyles.label}>
        {label}
      </label>
      <Input
        id={`settings-${id}`}
        className={multiline ? formStyles.textarea : formStyles.input}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={Boolean(error)}
        aria-describedby={note ? `settings-${id}-note` : undefined}
        {...rest}
      />
      {note ? (
        <span
          id={`settings-${id}-note`}
          className={error ? formStyles.fieldError : formStyles.helperText}
        >
          {note}
        </span>
      ) : null}
    </div>
  );
}

function Section({ title, hint, action, children }) {
  return (
    <section className={styles.section} aria-label={title}>
      <div className={formStyles.sectionHeader}>
        <div>
          <h2 className={styles.sectionTitle}>{title}</h2>
          {hint ? <p className={formStyles.helperText}>{hint}</p> : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export default function SettingsForm({ initialSettings }) {
  const [form, setForm] = useState(initialSettings);
  const [saved, setSaved] = useState(initialSettings);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  const isDirty = JSON.stringify(form) !== JSON.stringify(saved);

  useEffect(() => {
    if (!isDirty) return;
    const onBeforeUnload = (event) => event.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [isDirty]);

  function setField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setFieldErrors((prev) => ({ ...prev, [key]: undefined }));
    setJustSaved(false);
  }

  function setSocial(id, value) {
    setForm((prev) => ({ ...prev, socials: { ...prev.socials, [id]: value } }));
    setFieldErrors((prev) => ({ ...prev, [id]: undefined }));
    setJustSaved(false);
  }

  function changeSlides(update) {
    setForm((prev) => ({ ...prev, slides: update(prev.slides) }));
    setFieldErrors((prev) => ({ ...prev, slides: undefined }));
    setJustSaved(false);
  }

  function updateSlide(index, changes) {
    changeSlides((slides) =>
      slides.map((slide, i) => (i === index ? { ...slide, ...changes } : slide))
    );
  }

  function moveSlide(index, direction) {
    changeSlides((slides) => {
      const next = [...slides];
      const [moved] = next.splice(index, 1);
      next.splice(index + direction, 0, moved);
      return next;
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSaving) return;
    setIsSaving(true);
    setFormError("");

    try {
      const result = await saveSettingsAction(form);
      if (result.ok) {
        setForm(result.settings);
        setSaved(result.settings);
        setFieldErrors({});
        setJustSaved(true);
      } else {
        setFieldErrors(result.fieldErrors || {});
        setFormError(result.error);
      }
    } catch {
      setFormError("Could not save settings. Try again.");
    } finally {
      setIsSaving(false);
    }
  }

  // Props shared by every plain text field stored under `key`.
  const bind = (key) => ({
    id: key,
    value: form[key],
    onChange: (value) => setField(key, value),
    error: fieldErrors[key],
    disabled: isSaving,
  });

  return (
    <div className={shared.page}>
      <AdminNavbar active="settings" onLogoutError={setFormError} />

      <main className={shared.main}>
        <section className={shared.overviewCard} aria-label="Store settings">
          <div className={shared.overviewCopy}>
            <h1 className={shared.title}>Store Settings</h1>
            <p className={shared.subtitle}>
              Your store&apos;s name, look, and details. Changes show on the
              storefront as soon as you save.
            </p>
          </div>
          {!saved.whatsappNumber ? (
            <div className={shared.errorWell} role="status">
              <AlertCircleIcon size={18} />
              <span>
                Customers can&apos;t order until you add a WhatsApp number
                below.
              </span>
            </div>
          ) : null}
        </section>

        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          <Section title="Profile">
            <div className={formStyles.twoCol}>
              <Field {...bind("storeName")} label="Store name *" required />
              <Field
                {...bind("tagline")}
                label="Tagline"
                hint="Small text under the store name."
              />
            </div>
            <Field
              {...bind("bio")}
              label="Bio"
              hint="Shown on the homepage, in search results, and in the FAQ."
              multiline
              rows={3}
            />

            {[
              { key: "logoUrl", label: "Logo", isIcon: false },
              { key: "faviconUrl", label: "Favicon", isIcon: true },
            ].map(({ key, label, isIcon }) => (
              <div key={key} className={styles.mediaRow}>
                <div className={styles.mediaThumb}>
                  <ProductImage
                    src={form[key]}
                    alt={`${label} preview`}
                    fill
                    sizes="56px"
                  />
                </div>
                <div className={styles.mediaField}>
                  <Field
                    {...bind(key)}
                    label={label}
                    type="url"
                    placeholder="Upload, or paste an image URL"
                    hint={
                      isIcon
                        ? "The small icon in the browser tab. Square works best."
                        : undefined
                    }
                  />
                </div>
                <MediaUploadButton
                  label="Upload"
                  isIcon={isIcon}
                  onUploaded={(url) => setField(key, url)}
                  onError={setFormError}
                  disabled={isSaving}
                />
              </div>
            ))}
          </Section>

          <Section
            title="Homepage slideshow"
            hint={`Images or short videos, up to ${MAX_SLIDES}. Leave empty to hide the slideshow.`}
            action={
              <div className={styles.actions}>
                <MediaUploadButton
                  label="Upload media"
                  multiple
                  allowVideo
                  onUploaded={(url) =>
                    changeSlides((slides) => [
                      ...slides,
                      { ...EMPTY_SLIDE, url },
                    ])
                  }
                  onError={setFormError}
                  disabled={isSaving || form.slides.length >= MAX_SLIDES}
                />
                <button
                  type="button"
                  className={formStyles.smallBtn}
                  onClick={() =>
                    changeSlides((slides) => [...slides, EMPTY_SLIDE])
                  }
                  disabled={isSaving || form.slides.length >= MAX_SLIDES}
                >
                  <PlusIcon size={16} />
                  <span>Add by URL</span>
                </button>
              </div>
            }
          >
            {fieldErrors.slides ? (
              <span className={formStyles.fieldError} role="alert">
                {fieldErrors.slides}
              </span>
            ) : null}

            {form.slides.map((slide, index) => {
              const name = `Slide ${index + 1}`;
              return (
                <div key={index} className={styles.slide}>
                  <div className={styles.slideThumb}>
                    {isVideoUrl(slide.url) && isValidImageUrl(slide.url) ? (
                      <video
                        src={slide.url}
                        className={styles.slideVideo}
                        muted
                        playsInline
                        preload="metadata"
                        aria-label={`${name} preview`}
                      />
                    ) : (
                      <ProductImage
                        src={slide.url}
                        alt={`${name} preview`}
                        fill
                        sizes="120px"
                      />
                    )}
                  </div>

                  <div className={styles.slideFields}>
                    {[
                      ["url", "URL"],
                      ["label", "Title"],
                      ["caption", "Caption"],
                      ["alt", "Description for screen readers"],
                    ].map(([key, label]) => (
                      <input
                        key={key}
                        type={key === "url" ? "url" : "text"}
                        className={formStyles.input}
                        value={slide[key]}
                        onChange={(event) =>
                          updateSlide(index, { [key]: event.target.value })
                        }
                        placeholder={label}
                        aria-label={`${name} ${label}`}
                        disabled={isSaving}
                      />
                    ))}
                  </div>

                  <div className={formStyles.imageControls}>
                    <button
                      type="button"
                      className={formStyles.iconBtn}
                      onClick={() => moveSlide(index, -1)}
                      disabled={isSaving || index === 0}
                      aria-label={`Move ${name} up`}
                    >
                      <ChevronUpIcon size={16} />
                    </button>
                    <button
                      type="button"
                      className={formStyles.iconBtn}
                      onClick={() => moveSlide(index, 1)}
                      disabled={isSaving || index === form.slides.length - 1}
                      aria-label={`Move ${name} down`}
                    >
                      <ChevronDownIcon size={16} />
                    </button>
                    <button
                      type="button"
                      className={formStyles.iconBtn}
                      onClick={() =>
                        changeSlides((slides) =>
                          slides.filter((_, i) => i !== index)
                        )
                      }
                      disabled={isSaving}
                      aria-label={`Remove ${name}`}
                    >
                      <TrashIcon size={16} />
                    </button>
                  </div>
                </div>
              );
            })}
          </Section>

          <Section
            title="WhatsApp and socials"
            hint="Not displayed on the storefront for now. Customers only see the WhatsApp number once they place an order."
          >
            <Field
              {...bind("whatsappNumber")}
              label="WhatsApp number"
              type="tel"
              placeholder="2348012345678"
              hint="Orders are sent here. Include the country code."
            />
            <div className={formStyles.twoCol}>
              {SOCIAL_PLATFORMS.map(({ id, label }) => (
                <Field
                  key={id}
                  id={id}
                  label={label}
                  type="url"
                  placeholder="https://..."
                  value={form.socials[id] || ""}
                  onChange={(value) => setSocial(id, value)}
                  error={fieldErrors[id]}
                  disabled={isSaving}
                />
              ))}
            </div>
          </Section>

          <Section
            title="Location, hours, and delivery"
            hint="Shown in the footer. Blank fields are hidden."
          >
            <div className={formStyles.twoCol}>
              <Field {...bind("location")} label="Location" multiline rows={2} />
              <Field {...bind("hours")} label="Hours" multiline rows={2} />
            </div>
            <Field
              {...bind("deliveryInfo")}
              label="Delivery info"
              hint="Also answers the delivery question in the FAQ."
              multiline
              rows={3}
            />
          </Section>

          <Section title="Links" hint="Blank links are hidden.">
            <div className={formStyles.twoCol}>
              <Field
                {...bind("websiteUrl")}
                label="Website"
                type="url"
                placeholder="https://..."
              />
              <Field
                {...bind("contactUrl")}
                label="Contact page"
                type="url"
                placeholder="https://..."
              />
              <Field {...bind("heroLinkLabel")} label="Homepage button label" />
              <Field
                {...bind("heroLinkUrl")}
                label="Homepage button link"
                type="url"
                placeholder="https://..."
              />
            </div>
          </Section>

          {formError ? (
            <div className={shared.errorWell} role="alert">
              <AlertCircleIcon size={18} />
              <span>{formError}</span>
            </div>
          ) : null}

          <div className={styles.saveRow}>
            <span className={formStyles.helperText} role="status">
              {justSaved ? "Settings saved." : isDirty ? "Unsaved changes" : ""}
            </span>
            <button
              type="submit"
              className={formStyles.primaryBtn}
              disabled={isSaving || !isDirty}
            >
              {isSaving ? (
                <span className={formStyles.spinner} aria-hidden="true" />
              ) : (
                <CheckIcon size={18} />
              )}
              <span>{isSaving ? "Saving..." : "Save settings"}</span>
            </button>
          </div>
        </form>
      </main>

      <Footer />

      <BackToTop />
    </div>
  );
}
