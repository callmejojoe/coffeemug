"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertCircleIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  CloseIcon,
  EyeIcon,
  ImageIcon,
  PlusIcon,
  StarIcon,
  TagIcon,
  TrashIcon,
} from "@/components/Icons";
import ProductImage from "@/components/ProductImage";
import { isValidImageUrl, normalizeProductImages } from "@/lib/images";
import { formatMoney } from "@/lib/money";
import { deleteProductAction, saveProductAction } from "../actions";
import ListingPreviewModal from "./ListingPreviewModal";
import styles from "./ProductFormEditor.module.css";

const CURRENCIES = ["NGN", "USD", "GBP", "EUR"];

function formatEditablePrice(priceMinor) {
  const num = Number(priceMinor || 0) / 100;
  if (!Number.isFinite(num)) return "";
  return Number.isInteger(num) ? String(num) : String(num);
}

function slugify(value) {
  const cleaned = String(value || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned || "listing";
}

function arraysEqual(a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

export default function ProductFormEditor({
  product = null,
  existingTags = [],
  allProducts = [],
  onClose,
  onSaved,
  onDeleted,
}) {
  const isEdit = Boolean(product?.id);

  const initialSnapshot = useMemo(
    () => ({
      title: (product?.title || "").trim(),
      slug: (product?.slug || "").trim(),
      price: product ? formatEditablePrice(product.priceMinor) : "",
      currency: product?.currency || "NGN",
      stock: product
        ? Number(product.stock) >= 200000
          ? ""
          : String(product.stock)
        : "",
      isActive: product ? Boolean(product.isActive) : true,
      description: (product?.description || "").trim(),
      images: (product?.images || [])
        .map((img) => (typeof img === "string" ? img.trim() : img?.url?.trim() || ""))
        .filter(Boolean),
      tags: Array.isArray(product?.tags) ? [...product.tags] : [],
    }),
    [product]
  );

  const [title, setTitle] = useState(product?.title || "");
  const [slug, setSlug] = useState(product?.slug || "");
  const [slugTouched, setSlugTouched] = useState(Boolean(product?.slug));
  const [price, setPrice] = useState(
    product ? formatEditablePrice(product.priceMinor) : ""
  );
  const [currency, setCurrency] = useState(product?.currency || "NGN");
  const [stock, setStock] = useState(
    product
      ? Number(product.stock) >= 200000
        ? ""
        : String(product.stock)
      : ""
  );
  const [isActive, setIsActive] = useState(
    product ? Boolean(product.isActive) : true
  );
  const [description, setDescription] = useState(product?.description || "");
  const [images, setImages] = useState(() => {
    const urls = (product?.images || [])
      .map((img) => (typeof img === "string" ? img : img?.url || ""))
      .filter(Boolean);
    return urls.length > 0 ? urls : [""];
  });
  const [tags, setTags] = useState(() =>
    Array.isArray(product?.tags) ? [...product.tags] : []
  );
  const [tagInput, setTagInput] = useState("");

  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState(null); // null | 'discard' | 'delete'
  const [previewOpen, setPreviewOpen] = useState(false);

  const isBusy = isSaving || isDeleting;

  const currentCleanedImages = useMemo(
    () => images.map((url) => url.trim()).filter(Boolean),
    [images]
  );

  const isDirty = useMemo(() => {
    return (
      title.trim() !== initialSnapshot.title ||
      slug.trim() !== initialSnapshot.slug ||
      price.trim() !== initialSnapshot.price ||
      currency !== initialSnapshot.currency ||
      stock.trim() !== initialSnapshot.stock ||
      isActive !== initialSnapshot.isActive ||
      description.trim() !== initialSnapshot.description ||
      !arraysEqual(currentCleanedImages, initialSnapshot.images) ||
      !arraysEqual(tags, initialSnapshot.tags)
    );
  }, [
    title,
    slug,
    price,
    currency,
    stock,
    isActive,
    description,
    currentCleanedImages,
    tags,
    initialSnapshot,
  ]);

  useEffect(() => {
    if (!isDirty) return;
    const onBeforeUnload = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [isDirty]);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key !== "Escape") return;
      if (previewOpen) return;
      if (confirmDialog) {
        setConfirmDialog(null);
        return;
      }
      if (isBusy) return;
      if (isDirty) {
        setConfirmDialog("discard");
      } else {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [previewOpen, confirmDialog, isBusy, isDirty, onClose]);

  const suggestedTags = useMemo(() => {
    const selected = new Set(tags);
    const query = tagInput.trim().toLowerCase();
    return existingTags.filter((tag) => {
      if (selected.has(tag)) return false;
      if (!query) return true;
      return tag.includes(query);
    });
  }, [existingTags, tags, tagInput]);

  const parsedPriceNumber = Number(price.trim());
  const livePriceMinor =
    price.trim() !== "" && Number.isFinite(parsedPriceNumber) && parsedPriceNumber >= 0
      ? Math.round(parsedPriceNumber * 100)
      : null;

  const draftProduct = useMemo(() => {
    const trimmedTitle = title.trim() || "Untitled Listing";
    const trimmedStock = stock.trim();
    const parsedStock =
      trimmedStock === ""
        ? 200000
        : Math.max(0, Math.floor(Number(trimmedStock) || 0));

    return {
      id: product?.id || 0,
      slug: slug.trim() || slugify(trimmedTitle),
      title: trimmedTitle,
      description: description.trim() || null,
      priceMinor: livePriceMinor ?? 0,
      currency,
      stock: parsedStock,
      isActive,
      images: normalizeProductImages(currentCleanedImages, trimmedTitle),
      tags,
    };
  }, [
    product?.id,
    slug,
    title,
    description,
    livePriceMinor,
    currency,
    stock,
    isActive,
    currentCleanedImages,
    tags,
  ]);

  const relatedPreviewProducts = useMemo(() => {
    const currentTags = new Set(tags);
    return allProducts
      .filter(
        (item) =>
          item.id !== product?.id &&
          item.isActive &&
          Number(item.stock) > 0
      )
      .sort((a, b) => {
        const aMatches = (a.tags || []).filter((t) => currentTags.has(t)).length;
        const bMatches = (b.tags || []).filter((t) => currentTags.has(t)).length;
        return bMatches - aMatches;
      })
      .slice(0, 6);
  }, [allProducts, product?.id, tags]);

  function handleTitleChange(nextTitle) {
    setTitle(nextTitle);
    if (!isEdit && !slugTouched) {
      setSlug(nextTitle.trim() ? slugify(nextTitle) : "");
    }
    if (fieldErrors.title) {
      setFieldErrors((prev) => ({ ...prev, title: undefined }));
    }
  }

  function handleRequestClose() {
    if (isBusy) return;
    if (isDirty) {
      setConfirmDialog("discard");
    } else {
      onClose();
    }
  }

  function handleImageChange(index, value) {
    setImages((prev) => prev.map((item, idx) => (idx === index ? value : item)));
    if (fieldErrors.images) {
      setFieldErrors((prev) => ({ ...prev, images: undefined }));
    }
  }

  function handleAddImageSlot() {
    setImages((prev) => [...prev, ""]);
  }

  function handleRemoveImageSlot(index) {
    setImages((prev) => prev.filter((_, idx) => idx !== index));
    if (fieldErrors.images) {
      setFieldErrors((prev) => ({ ...prev, images: undefined }));
    }
  }

  function handleMoveImage(index, direction) {
    const target = index + direction;
    setImages((prev) => {
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
  }

  function handleMakeCover(index) {
    if (index <= 0) return;
    setImages((prev) => {
      const next = [...prev];
      const [chosen] = next.splice(index, 1);
      next.unshift(chosen);
      return next;
    });
  }

  function addTagValue(rawValue) {
    const cleaned = String(rawValue || "")
      .trim()
      .toLowerCase()
      .replace(/,+$/, "");
    if (!cleaned) return;
    setTags((prev) => (prev.includes(cleaned) ? prev : [...prev, cleaned]));
    setTagInput("");
  }

  function handleRemoveTag(tagToRemove) {
    setTags((prev) => prev.filter((tag) => tag !== tagToRemove));
  }

  function validateForm() {
    const errors = {};

    if (!title.trim()) {
      errors.title = "Title is required.";
    }

    const trimmedPrice = price.trim();
    const numPrice = Number(trimmedPrice);
    if (!trimmedPrice || !Number.isFinite(numPrice) || numPrice < 0) {
      errors.price = "Price is required and must be 0 or greater.";
    }

    const trimmedStock = stock.trim();
    if (trimmedStock !== "") {
      const numStock = Number(trimmedStock);
      if (!Number.isInteger(numStock) || numStock < 0) {
        errors.stock =
          "Stock must be a whole number (0 or greater), or blank for services.";
      }
    }

    for (const url of currentCleanedImages) {
      if (!isValidImageUrl(url)) {
        errors.images =
          "Every image URL must be a valid https://, http://, or /path URL.";
        break;
      }
    }

    return errors;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (isBusy) return;

    setFormError("");
    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setFormError("Please fix the highlighted fields before saving.");
      return;
    }

    setIsSaving(true);
    try {
      const result = await saveProductAction({
        id: product?.id || null,
        title: title.trim(),
        slug: slug.trim(),
        price: price.trim(),
        currency,
        stock: stock.trim(),
        isActive,
        description: description.trim(),
        images: currentCleanedImages,
        tags,
      });

      if (!result?.ok) {
        setFieldErrors(result?.fieldErrors || {});
        setFormError(result?.error || "Could not save listing.");
        return;
      }

      onSaved?.(result.product, isEdit ? "edit" : "add");
    } catch {
      setFormError("Unexpected error while saving listing.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!isEdit || isBusy) return;
    setIsDeleting(true);
    setFormError("");
    try {
      const result = await deleteProductAction(product.id);
      if (!result?.ok) {
        setConfirmDialog(null);
        setFormError(result?.error || "Could not delete listing.");
        return;
      }
      onDeleted?.(product.id, product.title);
    } catch {
      setConfirmDialog(null);
      setFormError("Unexpected error while deleting listing.");
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div
      className={styles.scrim}
      onClick={(event) => {
        if (event.target === event.currentTarget) handleRequestClose();
      }}
    >
      <div
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-editor-title"
      >
        <div className={styles.header}>
          <div className={styles.headerCopy}>
            <span className={styles.eyebrow}>
              <span className={styles.accentDot} aria-hidden="true" />
              <span>{isEdit ? "Edit Listing" : "New Listing"}</span>
              {isDirty ? (
                <span className={styles.unsavedTag}>· Unsaved</span>
              ) : null}
            </span>
            <h2 id="product-editor-title" className={styles.title}>
              {isEdit ? product.title : "Add a CoffeeMug Listing"}
            </h2>
          </div>

          <button
            type="button"
            className={styles.closeBtn}
            onClick={handleRequestClose}
            disabled={isBusy}
            aria-label="Close editor"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        {formError ? (
          <div className={styles.errorWell} role="alert">
            <AlertCircleIcon size={18} />
            <span>{formError}</span>
          </div>
        ) : null}

        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          <div className={styles.twoCol}>
            <div className={styles.field}>
              <label htmlFor="editor-title" className={styles.label}>
                Title <span className={styles.requiredMark}>*</span>
              </label>
              <input
                id="editor-title"
                type="text"
                className={styles.input}
                value={title}
                onChange={(event) => handleTitleChange(event.target.value)}
                placeholder="e.g. Matte Ceramic Pour-Over Mug"
                required
                disabled={isBusy}
              />
              {fieldErrors.title ? (
                <span className={styles.fieldError}>{fieldErrors.title}</span>
              ) : null}
            </div>

            <div className={styles.field}>
              <label htmlFor="editor-slug" className={styles.label}>
                URL Slug
              </label>
              <input
                id="editor-slug"
                type="text"
                className={styles.input}
                value={slug}
                onChange={(event) => {
                  setSlugTouched(true);
                  setSlug(event.target.value);
                  if (fieldErrors.slug) {
                    setFieldErrors((prev) => ({ ...prev, slug: undefined }));
                  }
                }}
                placeholder="auto-generated-from-title"
                disabled={isBusy}
              />
              {fieldErrors.slug ? (
                <span className={styles.fieldError}>{fieldErrors.slug}</span>
              ) : (
                <span className={styles.helperText}>
                  Store URL: /products/{slug.trim() || slugify(title)}
                </span>
              )}
            </div>
          </div>

          <div className={styles.threeCol}>
            <div className={styles.field}>
              <label htmlFor="editor-price" className={styles.label}>
                Price ({currency}) <span className={styles.requiredMark}>*</span>
              </label>
              <input
                id="editor-price"
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
                className={styles.input}
                value={price}
                onChange={(event) => {
                  setPrice(event.target.value);
                  if (fieldErrors.price) {
                    setFieldErrors((prev) => ({ ...prev, price: undefined }));
                  }
                }}
                placeholder="e.g. 30000"
                required
                disabled={isBusy}
              />
              {fieldErrors.price ? (
                <span className={styles.fieldError}>{fieldErrors.price}</span>
              ) : (
                <span className={styles.helperText}>
                  {livePriceMinor !== null
                    ? `Displays as ${formatMoney(livePriceMinor, currency)}`
                    : "Enter amount in major units (e.g. 30000 for ₦30,000)"}
                </span>
              )}
            </div>

            <div className={styles.field}>
              <label htmlFor="editor-currency" className={styles.label}>
                Currency
              </label>
              <select
                id="editor-currency"
                className={styles.select}
                value={currency}
                onChange={(event) => setCurrency(event.target.value)}
                disabled={isBusy}
              >
                {CURRENCIES.map((code) => (
                  <option key={code} value={code}>
                    {code}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.field}>
              <label htmlFor="editor-stock" className={styles.label}>
                Stock
              </label>
              <input
                id="editor-stock"
                type="number"
                min="0"
                step="1"
                inputMode="numeric"
                className={styles.input}
                value={stock}
                onChange={(event) => {
                  setStock(event.target.value);
                  if (fieldErrors.stock) {
                    setFieldErrors((prev) => ({ ...prev, stock: undefined }));
                  }
                }}
                placeholder="Blank for services"
                disabled={isBusy}
              />
              {fieldErrors.stock ? (
                <span className={styles.fieldError}>{fieldErrors.stock}</span>
              ) : (
                <span className={styles.helperText}>
                  Leave blank for services (unlimited). Enter 0 for sold out.
                </span>
              )}
            </div>
          </div>

          <div className={styles.statusRow}>
            <div className={styles.statusCopy}>
              <span className={styles.label}>Storefront Visibility</span>
              <span className={styles.helperText}>
                {isActive
                  ? "Active — visible on the storefront when stock is above 0."
                  : "Marked sold / hidden — excluded from the storefront."}
              </span>
            </div>

            <div className={styles.switchWrap}>
              <span className={styles.switchLabel}>
                {isActive ? "Available" : "Sold / Hidden"}
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={isActive}
                aria-label="Toggle storefront availability"
                className={styles.toggle}
                onClick={() => setIsActive((prev) => !prev)}
                disabled={isBusy}
              />
            </div>
          </div>

          <div className={styles.field}>
            <label htmlFor="editor-description" className={styles.label}>
              Description
            </label>
            <textarea
              id="editor-description"
              className={styles.textarea}
              rows={3}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Describe the item, dimensions, or what the service includes..."
              disabled={isBusy}
            />
          </div>

          <section className={styles.sectionWell} aria-label="Listing images">
            <div className={styles.sectionHeader}>
              <div className={styles.sectionTitleGroup}>
                <span className={styles.sectionIconChip} aria-hidden="true">
                  <ImageIcon size={16} />
                </span>
                <div>
                  <h3 className={styles.sectionTitle}>Images</h3>
                  <p className={styles.helperText}>
                    First image is the cover on store cards. All images appear in
                    Quick View and on the product page.
                  </p>
                </div>
              </div>

              <button
                type="button"
                className={styles.smallBtn}
                onClick={handleAddImageSlot}
                disabled={isBusy}
              >
                <PlusIcon size={16} />
                <span>Add image</span>
              </button>
            </div>

            {fieldErrors.images ? (
              <span className={styles.fieldError}>{fieldErrors.images}</span>
            ) : null}

            {images.length === 0 ? (
              <div className={styles.emptySubWell}>
                <p className={styles.helperText}>
                  No image URLs added yet. Click &ldquo;Add image&rdquo; to add
                  a cover and gallery photos.
                </p>
              </div>
            ) : (
              <div className={styles.imageList}>
                {images.map((url, index) => {
                  const trimmed = url.trim();
                  const validPreview = isValidImageUrl(trimmed) ? trimmed : "";
                  const isCover = index === 0;

                  return (
                    <div key={index} className={styles.imageRow}>
                      <div className={styles.imageThumb}>
                        <ProductImage
                          src={validPreview}
                          alt={title.trim() || `Image ${index + 1}`}
                          fill
                          sizes="56px"
                        />
                      </div>

                      <div className={styles.imageInputCol}>
                        <div className={styles.imageMetaRow}>
                          <span
                            className={`${styles.imageBadge} ${
                              isCover ? styles.imageBadgeCover : ""
                            }`}
                          >
                            {isCover ? (
                              <span
                                className={styles.accentDot}
                                aria-hidden="true"
                              />
                            ) : null}
                            <span>
                              {isCover ? "Cover image" : `Gallery #${index + 1}`}
                            </span>
                          </span>

                          {!isCover ? (
                            <button
                              type="button"
                              className={styles.makeCoverBtn}
                              onClick={() => handleMakeCover(index)}
                              disabled={isBusy}
                            >
                              <StarIcon size={14} />
                              <span>Make cover</span>
                            </button>
                          ) : null}
                        </div>

                        <input
                          type="url"
                          className={styles.input}
                          value={url}
                          onChange={(event) =>
                            handleImageChange(index, event.target.value)
                          }
                          onKeyDown={(event) => {
                            if (event.key === "Enter") event.preventDefault();
                          }}
                          placeholder="https://... or /slides/slide-1.svg"
                          aria-label={`Image URL ${index + 1}`}
                          disabled={isBusy}
                        />
                      </div>

                      <div className={styles.imageControls}>
                        <button
                          type="button"
                          className={styles.iconBtn}
                          onClick={() => handleMoveImage(index, -1)}
                          disabled={isBusy || index === 0}
                          aria-label={`Move image ${index + 1} up`}
                          title="Move up"
                        >
                          <ChevronUpIcon size={16} />
                        </button>
                        <button
                          type="button"
                          className={styles.iconBtn}
                          onClick={() => handleMoveImage(index, 1)}
                          disabled={isBusy || index === images.length - 1}
                          aria-label={`Move image ${index + 1} down`}
                          title="Move down"
                        >
                          <ChevronDownIcon size={16} />
                        </button>
                        <button
                          type="button"
                          className={styles.iconBtn}
                          onClick={() => handleRemoveImageSlot(index)}
                          disabled={isBusy}
                          aria-label={`Remove image ${index + 1}`}
                          title="Remove image"
                        >
                          <TrashIcon size={16} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className={styles.sectionWell} aria-label="Listing tags">
            <div className={styles.sectionHeader}>
              <div className={styles.sectionTitleGroup}>
                <span className={styles.sectionIconChip} aria-hidden="true">
                  <TagIcon size={16} />
                </span>
                <div>
                  <h3 className={styles.sectionTitle}>Tags</h3>
                  <p className={styles.helperText}>
                    Used for storefront filtering and related listings. Pick an
                    existing tag or type a new one.
                  </p>
                </div>
              </div>
            </div>

            {tags.length > 0 ? (
              <div className={styles.selectedTags} aria-label="Selected tags">
                {tags.map((tag) => (
                  <span key={tag} className={styles.tagChip}>
                    <span>{tag}</span>
                    <button
                      type="button"
                      className={styles.tagRemoveBtn}
                      onClick={() => handleRemoveTag(tag)}
                      disabled={isBusy}
                      aria-label={`Remove tag ${tag}`}
                    >
                      <CloseIcon size={14} />
                    </button>
                  </span>
                ))}
              </div>
            ) : null}

            <div className={styles.tagInputRow}>
              <input
                type="text"
                className={styles.input}
                value={tagInput}
                onChange={(event) => setTagInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === ",") {
                    event.preventDefault();
                    addTagValue(tagInput);
                  }
                }}
                placeholder="Type a tag and press Enter..."
                aria-label="Add tag"
                disabled={isBusy}
              />
              <button
                type="button"
                className={styles.smallBtn}
                onClick={() => addTagValue(tagInput)}
                disabled={isBusy || !tagInput.trim()}
              >
                <PlusIcon size={16} />
                <span>Add tag</span>
              </button>
            </div>

            {suggestedTags.length > 0 ? (
              <div className={styles.suggestionsBlock}>
                <span className={styles.suggestionsLabel}>
                  {tagInput.trim()
                    ? "Matching existing tags:"
                    : "Existing tags:"}
                </span>
                <div className={styles.suggestionsList}>
                  {suggestedTags.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      className={styles.suggestionBtn}
                      onClick={() => addTagValue(tag)}
                      disabled={isBusy}
                    >
                      <PlusIcon size={13} />
                      <span>{tag}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </section>

          <div className={styles.footerActions}>
            <div className={styles.footerLeft}>
              <button
                type="button"
                className={styles.secondaryBtn}
                onClick={handleRequestClose}
                disabled={isBusy}
              >
                <span>Cancel</span>
              </button>

              {isEdit ? (
                <button
                  type="button"
                  className={styles.secondaryBtn}
                  onClick={() => setConfirmDialog("delete")}
                  disabled={isBusy}
                >
                  <TrashIcon size={16} />
                  <span>Delete</span>
                </button>
              ) : null}
            </div>

            <div className={styles.footerRight}>
              <button
                type="button"
                className={styles.secondaryBtn}
                onClick={() => setPreviewOpen(true)}
                disabled={isBusy}
              >
                <EyeIcon size={16} />
                <span>Preview</span>
              </button>

              <button
                type="submit"
                className={styles.primaryBtn}
                disabled={isBusy}
              >
                {isSaving ? (
                  <>
                    <span className={styles.spinner} aria-hidden="true" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <CheckIcon size={18} />
                    <span>{isEdit ? "Save changes" : "Save listing"}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>

        {confirmDialog ? (
          <div
            className={styles.confirmScrim}
            onClick={(event) => {
              if (event.target === event.currentTarget && !isBusy) {
                setConfirmDialog(null);
              }
            }}
          >
            <div
              className={styles.confirmCard}
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="confirm-dialog-title"
            >
              <div className={styles.confirmHeader}>
                <span className={styles.confirmIconChip} aria-hidden="true">
                  <AlertCircleIcon size={20} />
                </span>
                <h3 id="confirm-dialog-title" className={styles.confirmTitle}>
                  {confirmDialog === "delete"
                    ? "Delete this listing?"
                    : "Discard unsaved changes?"}
                </h3>
              </div>

              <p className={styles.confirmText}>
                {confirmDialog === "delete"
                  ? `This will permanently delete "${product?.title}" from the database and remove it from the storefront.`
                  : "You have unsaved changes in this form. Closing now will discard them."}
              </p>

              <div className={styles.confirmActions}>
                <button
                  type="button"
                  className={styles.secondaryBtn}
                  onClick={() => setConfirmDialog(null)}
                  disabled={isBusy}
                >
                  <span>
                    {confirmDialog === "delete"
                      ? "Keep listing"
                      : "Keep editing"}
                  </span>
                </button>

                {confirmDialog === "delete" ? (
                  <button
                    type="button"
                    className={styles.primaryBtn}
                    onClick={handleConfirmDelete}
                    disabled={isBusy}
                  >
                    {isDeleting ? (
                      <>
                        <span className={styles.spinner} aria-hidden="true" />
                        <span>Deleting...</span>
                      </>
                    ) : (
                      <>
                        <TrashIcon size={16} />
                        <span>Confirm delete</span>
                      </>
                    )}
                  </button>
                ) : (
                  <button
                    type="button"
                    className={styles.primaryBtn}
                    onClick={onClose}
                  >
                    <span>Discard changes</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : null}
      </div>

      {previewOpen ? (
        <ListingPreviewModal
          product={draftProduct}
          relatedProducts={relatedPreviewProducts}
          onClose={() => setPreviewOpen(false)}
        />
      ) : null}
    </div>
  );
}
