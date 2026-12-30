"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import Dialog from "@/components/Dialog";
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
import { isUnlimitedStock } from "@/lib/constants";
import { focusFirstError } from "@/lib/focus-first-error";
import {
  imageUrlError,
  isValidImageUrl,
  normalizeProductImages,
} from "@/lib/images";
import {
  PRICE_ERROR,
  STOCK_ERROR,
  parsePrice,
  parseStock,
  parseVariants,
} from "@/lib/listing-input";
import { CURRENCY_SYMBOL, formatMoney } from "@/lib/money";
import { CURRENCY } from "@/lib/store-config.mjs";
import { moveItem } from "@/lib/move-item";
import { useDragReorder } from "@/lib/use-drag-reorder";
import { useUploads } from "@/lib/use-uploads";
import { variantColumns } from "@/lib/variants";
import { deleteProductAction, saveProductAction } from "../actions";
import DragHandle from "./DragHandle";
import ListingPreviewModal from "./ListingPreviewModal";
import MediaUploadButton from "./MediaUploadButton";
import StatusSelect from "./StatusSelect";
import VariantsEditor from "./VariantsEditor";
import dragStyles from "./DragHandle.module.css";
import styles from "./ProductFormEditor.module.css";

const STATUS_HINTS = {
  draft: "Private. Only you can see it, here in the admin.",
  available: "In the store, as long as stock is above 0.",
  sold: "Out of the catalog, but its page stays up and says Sold.",
};

function formatEditablePrice(priceMinor) {
  const num = Number(priceMinor || 0) / 100;
  if (!Number.isFinite(num)) return "";
  return Number.isInteger(num) ? String(num) : String(num);
}

function formatEditableStock(stock) {
  return isUnlimitedStock(stock) ? "" : String(stock);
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

function withTag(tags, rawValue) {
  const cleaned = rawValue.trim().toLowerCase().replace(/,+$/, "");
  return !cleaned || tags.includes(cleaned) ? tags : [...tags, cleaned];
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
      stock: product ? formatEditableStock(product.stock) : "",
      variants: (product?.variants || []).map((variant) => ({
        id: variant.id,
        name: variant.name,
        price: formatEditablePrice(variant.priceMinor),
        stock: formatEditableStock(variant.stock),
      })),
      status: product?.status || "available",
      description: (product?.description || "").trim(),
      images: (product?.images || [])
        .map((img) =>
          typeof img === "string" ? img.trim() : img?.url?.trim() || ""
        )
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
  const [stock, setStock] = useState(initialSnapshot.stock);
  const [variants, setVariants] = useState(initialSnapshot.variants);
  const hasVariants = variants.length > 0;
  const [status, setStatus] = useState(product?.status || "available");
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
  const formRef = useRef(null);
  const uploads = useUploads();

  const currentCleanedImages = useMemo(
    () => images.map((url) => url.trim()).filter(Boolean),
    [images]
  );

  const isDirty = useMemo(() => {
    return (
      title.trim() !== initialSnapshot.title ||
      slug.trim() !== initialSnapshot.slug ||
      price.trim() !== initialSnapshot.price ||
      stock.trim() !== initialSnapshot.stock ||
      JSON.stringify(variants) !== JSON.stringify(initialSnapshot.variants) ||
      status !== initialSnapshot.status ||
      description.trim() !== initialSnapshot.description ||
      !arraysEqual(currentCleanedImages, initialSnapshot.images) ||
      !arraysEqual(tags, initialSnapshot.tags) ||
      tagInput.trim() !== ""
    );
  }, [
    title,
    slug,
    price,
    stock,
    variants,
    status,
    description,
    currentCleanedImages,
    tags,
    tagInput,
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

  const suggestedTags = useMemo(() => {
    const selected = new Set(tags);
    const query = tagInput.trim().toLowerCase();
    return existingTags.filter((tag) => {
      if (selected.has(tag)) return false;
      if (!query) return true;
      return tag.includes(query);
    });
  }, [existingTags, tags, tagInput]);

  const livePriceMinor = parsePrice(price);

  const draftProduct = useMemo(() => {
    const trimmedTitle = title.trim() || "Untitled Listing";
    const draftVariants = variants.map((row, index) => ({
      id: String(index),
      name: row.name.trim() || `Option ${index + 1}`,
      priceMinor: parsePrice(row.price) ?? 0,
      stock: parseStock(row.stock) ?? 0,
    }));

    return {
      id: product?.id || 0,
      slug: slug.trim() || slugify(trimmedTitle),
      title: trimmedTitle,
      description: description.trim() || null,
      priceMinor: livePriceMinor ?? 0,
      stock: parseStock(stock) ?? 0,
      ...(draftVariants.length > 0 ? variantColumns(draftVariants) : {}),
      status,
      images: normalizeProductImages(currentCleanedImages, trimmedTitle),
      tags,
    };
  }, [
    product?.id,
    slug,
    title,
    description,
    livePriceMinor,
    stock,
    variants,
    status,
    currentCleanedImages,
    tags,
  ]);

  const relatedPreviewProducts = useMemo(() => {
    const currentTags = new Set(tags);
    return allProducts
      .filter(
        (item) =>
          item.id !== product?.id &&
          item.status === "available" &&
          item.stock > 0
      )
      .sort((a, b) => {
        const aMatches = (a.tags || []).filter((t) =>
          currentTags.has(t)
        ).length;
        const bMatches = (b.tags || []).filter((t) =>
          currentTags.has(t)
        ).length;
        return bMatches - aMatches;
      })
      .slice(0, 6);
  }, [allProducts, product?.id, tags]);

  // Starts from the price already typed. Stock starts at 0 when the option before
  // it is counted, so that forgetting it can't make one unlimited.
  function handleAddVariant() {
    const last = variants.at(-1) || { price, stock: "" };
    const nextStock = hasVariants ? (last.stock.trim() ? "0" : "") : stock;
    setVariants([
      ...variants,
      { name: "", price: last.price, stock: nextStock },
    ]);
  }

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
      uploads.clean();
      onClose();
    }
  }

  function handleImageChange(index, value) {
    setImages((prev) =>
      prev.map((item, idx) => (idx === index ? value : item))
    );
    if (fieldErrors.images) {
      setFieldErrors((prev) => ({ ...prev, images: undefined }));
    }
  }

  function handleAddImageSlot() {
    setImages((prev) => [...prev, ""]);
  }

  function handleImageUploaded(url) {
    uploads.track(url);
    setImages((prev) => [...prev.filter((item) => item.trim()), url]);
  }

  function handleRemoveImageSlot(index) {
    setImages((prev) => prev.filter((_, idx) => idx !== index));
    if (fieldErrors.images) {
      setFieldErrors((prev) => ({ ...prev, images: undefined }));
    }
  }

  function moveImage(from, to) {
    setImages((prev) => moveItem(prev, from, to));
  }
  const { listRef, draggedIndex, startDrag } = useDragReorder(moveImage);

  function addTagValue(rawValue) {
    setTags((prev) => withTag(prev, rawValue));
    setTagInput("");
  }

  function handleRemoveTag(tagToRemove) {
    setTags((prev) => prev.filter((tag) => tag !== tagToRemove));
  }

  function showErrors(message, errors = {}) {
    flushSync(() => {
      setIsSaving(false); // fields can't take focus while disabled
      setFieldErrors(errors);
      setFormError(message);
    });
    focusFirstError(formRef.current);
  }

  function validateForm() {
    const errors = {};

    if (!title.trim()) {
      errors.title = "Title is required.";
    }

    if (hasVariants) {
      const { error } = parseVariants(variants);
      if (error) errors.variants = error;
    } else {
      if (livePriceMinor === null) errors.price = PRICE_ERROR;
      if (parseStock(stock) === null) errors.stock = STOCK_ERROR;
    }

    const badImage = currentCleanedImages.find((url) => imageUrlError(url));
    if (badImage) errors.images = imageUrlError(badImage);

    return errors;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (isBusy) return;

    setFormError("");
    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      showErrors("Please fix the highlighted fields before saving.", errors);
      return;
    }

    setIsSaving(true);
    try {
      const result = await saveProductAction({
        id: product?.id || null,
        title: title.trim(),
        slug: slug.trim(),
        price: price.trim(),
        stock: stock.trim(),
        keepStock: stock.trim() === initialSnapshot.stock,
        variants: variants.map((row) => ({
          ...row,
          keepStock: initialSnapshot.variants.some(
            ({ id, stock: before }) => id === row.id && before === row.stock.trim()
          ),
        })),
        status,
        description: description.trim(),
        images: currentCleanedImages,
        tags: withTag(tags, tagInput), // text typed without pressing "Add tag"
      });

      if (!result?.ok) {
        showErrors(
          result?.error || "Could not save listing.",
          result?.fieldErrors
        );
        return;
      }

      uploads.clean();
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
      uploads.clean();
      onDeleted?.(product.id, product.title);
    } catch {
      setConfirmDialog(null);
      setFormError("Unexpected error while deleting listing.");
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <Dialog
      onClose={handleRequestClose}
      className={styles.modal}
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
            {isEdit ? product.title : "Add a Listing"}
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

      <form
        ref={formRef}
        className={styles.form}
        onSubmit={handleSubmit}
        noValidate
      >
        <div className={styles.twoCol}>
          <div className={styles.field}>
            <label htmlFor="editor-title" className={styles.label}>
              Title <span className={styles.requiredMark}>*</span>
            </label>
            <input
              id="editor-title"
              aria-invalid={Boolean(fieldErrors.title)}
              aria-describedby="editor-title-note"
              type="text"
              className={styles.input}
              value={title}
              onChange={(event) => handleTitleChange(event.target.value)}
              placeholder="e.g. Matte Ceramic Pour-Over Mug"
              required
              disabled={isBusy}
            />
            {fieldErrors.title ? (
              <span id="editor-title-note" className={styles.fieldError}>
                {fieldErrors.title}
              </span>
            ) : null}
          </div>

          <div className={styles.field}>
            <label htmlFor="editor-slug" className={styles.label}>
              URL Slug
            </label>
            <input
              id="editor-slug"
              aria-invalid={Boolean(fieldErrors.slug)}
              aria-describedby="editor-slug-note"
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
              <span id="editor-slug-note" className={styles.fieldError}>
                {fieldErrors.slug}
              </span>
            ) : (
              <span id="editor-slug-note" className={styles.helperText}>
                Store URL: /products/{slug.trim() || slugify(title)}
                {isEdit && slug.trim() && slug.trim() !== product.slug ? (
                  <strong className={styles.slugWarning}>
                    This changes the link people already have. The old one,
                    /products/{product.slug}, will redirect here.
                  </strong>
                ) : null}
              </span>
            )}
          </div>
        </div>

        {hasVariants ? null : (
          <div className={styles.twoCol}>
            <div className={styles.field}>
              <label htmlFor="editor-price" className={styles.label}>
                Price ({CURRENCY_SYMBOL}) <span className={styles.requiredMark}>*</span>
              </label>
              <input
                id="editor-price"
                aria-invalid={Boolean(fieldErrors.price)}
                aria-describedby="editor-price-note"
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
                <span id="editor-price-note" className={styles.fieldError}>
                  {fieldErrors.price}
                </span>
              ) : (
                <span className={styles.helperText}>
                  {livePriceMinor !== null
                    ? `Displays as ${formatMoney(livePriceMinor)}`
                    : `Enter the amount in ${CURRENCY} (e.g. 30000 for ${formatMoney(3000000)})`}
                </span>
              )}
            </div>

            <div className={styles.field}>
              <label htmlFor="editor-stock" className={styles.label}>
                Stock
              </label>
              <input
                id="editor-stock"
                aria-invalid={Boolean(fieldErrors.stock)}
                aria-describedby="editor-stock-note"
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
                <span id="editor-stock-note" className={styles.fieldError}>
                  {fieldErrors.stock}
                </span>
              ) : (
                <span className={styles.helperText}>
                  Leave blank for services (unlimited). Enter 0 for sold out.
                </span>
              )}
            </div>
          </div>
        )}

        <VariantsEditor
          rows={variants}
          onChange={setVariants}
          onAdd={handleAddVariant}
          error={fieldErrors.variants}
          disabled={isBusy}
        />

        <div className={styles.statusRow}>
          <div className={styles.statusCopy}>
            <span className={styles.label}>Status</span>
            <span id="editor-status-note" className={styles.helperText}>
              {STATUS_HINTS[status]}
            </span>
          </div>

          <StatusSelect
            status={status}
            onChange={setStatus}
            label="Status"
            aria-describedby="editor-status-note"
            disabled={isBusy}
          />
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

            <div className={styles.imageControls}>
              <MediaUploadButton
                label="Upload photos"
                multiple
                onUploaded={handleImageUploaded}
                onError={setFormError}
                disabled={isBusy}
              />
              <button
                type="button"
                className={styles.smallBtn}
                onClick={handleAddImageSlot}
                disabled={isBusy}
              >
                <PlusIcon size={16} />
                <span>Add by URL</span>
              </button>
            </div>
          </div>

          {fieldErrors.images ? (
            <span className={styles.fieldError}>{fieldErrors.images}</span>
          ) : null}

          {images.length === 0 ? (
            <div className={styles.emptySubWell}>
              <p className={styles.helperText}>
                No images yet. Upload photos or add them by URL.
              </p>
            </div>
          ) : (
            <div ref={listRef} className={styles.imageList}>
              {images.map((url, index) => {
                const trimmed = url.trim();
                const validPreview = isValidImageUrl(trimmed) ? trimmed : "";
                const isCover = index === 0;

                return (
                  <div
                    key={index}
                    className={`${styles.imageRow} ${
                      draggedIndex === index ? dragStyles.dragged : ""
                    }`}
                  >
                    {images.length > 1 ? (
                      <DragHandle
                        onPointerDown={(event) => startDrag(event, index)}
                      />
                    ) : null}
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
                            onClick={() => moveImage(index, 0)}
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
                        aria-invalid={Boolean(
                          fieldErrors.images &&
                          trimmed &&
                          imageUrlError(trimmed)
                        )}
                        disabled={isBusy}
                      />
                    </div>

                    <div className={styles.imageControls}>
                      <button
                        type="button"
                        className={styles.iconBtn}
                        onClick={() => moveImage(index, index - 1)}
                        disabled={isBusy || index === 0}
                        aria-label={`Move image ${index + 1} up`}
                        data-tooltip="Move up"
                      >
                        <ChevronUpIcon size={16} />
                      </button>
                      <button
                        type="button"
                        className={styles.iconBtn}
                        onClick={() => moveImage(index, index + 1)}
                        disabled={isBusy || index === images.length - 1}
                        aria-label={`Move image ${index + 1} down`}
                        data-tooltip="Move down"
                      >
                        <ChevronDownIcon size={16} />
                      </button>
                      <button
                        type="button"
                        className={styles.iconBtn}
                        onClick={() => handleRemoveImageSlot(index)}
                        disabled={isBusy}
                        aria-label={`Remove image ${index + 1}`}
                        data-tooltip="Remove image"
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
                {tagInput.trim() ? "Matching existing tags:" : "Existing tags:"}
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

        <div className={styles.moreActions}>
          <button
            type="button"
            className={styles.secondaryBtn}
            onClick={() => setPreviewOpen(true)}
            disabled={isBusy}
          >
            <EyeIcon size={16} />
            <span>Preview</span>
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

        <div className={styles.saveBar}>
          {formError ? (
            <div className={styles.saveError} role="alert">
              <AlertCircleIcon size={18} />
              <span>{formError}</span>
            </div>
          ) : null}

          <button
            type="button"
            className={styles.secondaryBtn}
            onClick={handleRequestClose}
            disabled={isBusy}
          >
            <span>Cancel</span>
          </button>
          <button type="submit" className={styles.primaryBtn} disabled={isBusy}>
            {isSaving ? (
              <span className={styles.spinner} aria-hidden="true" />
            ) : (
              <CheckIcon size={18} />
            )}
            <span>
              {isSaving
                ? "Saving..."
                : isEdit
                  ? "Save changes"
                  : "Save listing"}
            </span>
          </button>
        </div>
      </form>

      {confirmDialog ? (
        <Dialog
          onClose={() => {
            if (!isBusy) setConfirmDialog(null);
          }}
          className={styles.confirmCard}
          role="alertdialog"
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
                {confirmDialog === "delete" ? "Keep listing" : "Keep editing"}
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
                onClick={() => {
                  uploads.clean();
                  onClose();
                }}
              >
                <span>Discard changes</span>
              </button>
            )}
          </div>
        </Dialog>
      ) : null}

      {previewOpen ? (
        <ListingPreviewModal
          product={draftProduct}
          relatedProducts={relatedPreviewProducts}
          onClose={() => setPreviewOpen(false)}
        />
      ) : null}
    </Dialog>
  );
}
