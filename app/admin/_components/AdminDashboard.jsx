"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import BackToTop from "@/components/BackToTop";
import Footer from "@/components/Footer";
import {
  AlertCircleIcon,
  CopyIcon,
  EditIcon,
  PlusIcon,
} from "@/components/Icons";
import ProductImage from "@/components/ProductImage";
import { LOW_STOCK, isUnlimitedStock } from "@/lib/constants";
import { showToast } from "@/lib/toast";
import { priceLabel } from "@/lib/variants";
import { setProductStatusAction } from "../actions";
import AdminNavbar from "./AdminNavbar";
import ProductFormEditor from "./ProductFormEditor";
import StatusSelect from "./StatusSelect";
import styles from "./AdminDashboard.module.css";

const FILTERS = {
  all: { label: "All", matches: () => true },
  available: { label: "Available", matches: (p) => p.status === "available" },
  draft: { label: "Drafts", matches: (p) => p.status === "draft" },
  sold: { label: "Sold", matches: (p) => p.status === "sold" },
  low: {
    label: "Low stock",
    // Any one option running low counts.
    matches: (p) =>
      p.status === "available" &&
      (p.variants.length > 0 ? p.variants : [p]).some(
        ({ stock }) => stock <= LOW_STOCK
      ),
  },
};

const STATUS_MESSAGES = {
  draft: (title) => `"${title}" is now a private draft.`,
  available: (title) => `"${title}" is now available.`,
  sold: (title) => `Marked "${title}" as sold.`,
};

export default function AdminDashboard({ initialProducts = [] }) {
  const [prevInitialProducts, setPrevInitialProducts] =
    useState(initialProducts);
  const [products, setProducts] = useState(initialProducts);
  const [filter, setFilter] = useState("all"); // a key of FILTERS
  const [searchQuery, setSearchQuery] = useState("");
  const [editorState, setEditorState] = useState({
    open: false,
    product: null,
  });
  const [savingIds, setSavingIds] = useState({});
  const [actionError, setActionError] = useState("");

  if (prevInitialProducts !== initialProducts) {
    setPrevInitialProducts(initialProducts);
    setProducts(initialProducts);
  }

  const allExistingTags = useMemo(() => {
    const set = new Set();
    for (const item of products) {
      for (const tag of item.tags || []) {
        if (tag) set.add(tag);
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [products]);

  const counts = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(FILTERS).map(([id, { matches }]) => [
          id,
          products.filter(matches).length,
        ])
      ),
    [products]
  );

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return products.filter((item) => {
      if (!FILTERS[filter].matches(item)) return false;
      const haystack = [item.title, item.slug, ...(item.tags || [])]
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [products, filter, searchQuery]);

  function openAddEditor() {
    setActionError("");
    setEditorState({ open: true, product: null });
  }

  function openEditEditor(product) {
    setActionError("");
    setEditorState({ open: true, product });
  }

  // Opens an unsaved copy, as a draft so it can't go live half finished.
  function openDuplicate({ id, slug, ...product }) {
    setActionError("");
    setEditorState({
      open: true,
      product: {
        ...product,
        title: `${product.title} (copy)`,
        status: "draft",
      },
    });
  }

  function closeEditor() {
    setEditorState({ open: false, product: null });
  }

  function handleSaved(savedProduct, mode) {
    setProducts((prev) => {
      if (mode === "edit") {
        return prev.map((item) =>
          item.id === savedProduct.id ? savedProduct : item
        );
      }
      return [savedProduct, ...prev];
    });
    closeEditor();
    showToast(
      mode === "edit"
        ? `Saved changes to "${savedProduct.title}".`
        : savedProduct.status === "draft"
          ? `Saved "${savedProduct.title}" as a draft.`
          : `Added "${savedProduct.title}" to the store.`
    );
  }

  function handleDeleted(deletedId, deletedTitle) {
    setProducts((prev) => prev.filter((item) => item.id !== deletedId));
    closeEditor();
    showToast(`Deleted "${deletedTitle}".`);
  }

  async function handleStatusChange(product, status) {
    setActionError("");
    setSavingIds((prev) => ({ ...prev, [product.id]: true }));

    try {
      const result = await setProductStatusAction(product.id, status);
      if (!result?.ok) {
        setActionError(result?.error || "Could not update listing status.");
        return;
      }

      setProducts((prev) =>
        prev.map((item) => (item.id === product.id ? result.product : item))
      );
      showToast(STATUS_MESSAGES[status](product.title));
    } catch {
      setActionError("Unexpected error while updating listing status.");
    } finally {
      setSavingIds((prev) => {
        const next = { ...prev };
        delete next[product.id];
        return next;
      });
    }
  }

  return (
    <div className={styles.page}>
      <AdminNavbar
        active="listings"
        onAdd={openAddEditor}
        onLogoutError={setActionError}
      />

      <main className={styles.main}>
        <section
          className={styles.overviewCard}
          aria-label="Inventory overview"
        >
          <div className={styles.overviewTop}>
            <div className={styles.overviewCopy}>
              <span className={styles.eyebrow}>
                <span className={styles.accentDot} aria-hidden="true" />
                <span>Admin Studio</span>
              </span>
              <h1 className={styles.title}>Listings Manager</h1>
              <p className={styles.subtitle}>
                Add, edit, and preview listings, or change their status. Changes
                show on the storefront as soon as you save.
              </p>
            </div>
          </div>

          <div className={styles.controlsRow}>
            <div className={styles.searchWrap}>
              <input
                type="search"
                className={styles.searchInput}
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search by title, slug, or tag..."
                aria-label="Search listings"
              />
            </div>

            <div
              className={styles.segmented}
              role="tablist"
              aria-label="Filter listings by status"
            >
              {Object.entries(FILTERS).map(([id, { label }]) => {
                const active = filter === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    className={`${styles.segmentBtn} ${
                      active ? styles.segmentBtnActive : ""
                    }`}
                    onClick={() => setFilter(id)}
                  >
                    {label} ({counts[id]})
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {actionError ? (
          <div className={styles.errorWell} role="alert">
            <AlertCircleIcon size={18} />
            <span>{actionError}</span>
          </div>
        ) : null}

        {filteredProducts.length === 0 ? (
          <section className={styles.emptyCard} aria-label="No listings">
            <div className={styles.emptyWell}>
              <h2 className={styles.emptyTitle}>
                {products.length === 0
                  ? "No listings in the database yet"
                  : "No listings match your filter"}
              </h2>
              <p className={styles.emptyText}>
                {products.length === 0
                  ? "Create your first product or service listing to get started."
                  : "Try clearing your search query or switching the status filter."}
              </p>
            </div>

            {products.length === 0 ? (
              <button
                type="button"
                className={styles.primaryBtn}
                onClick={openAddEditor}
              >
                <PlusIcon size={18} />
                <span>Add first listing</span>
              </button>
            ) : (
              <button
                type="button"
                className={styles.secondaryBtn}
                onClick={() => {
                  setFilter("all");
                  setSearchQuery("");
                }}
              >
                <span>Reset filters</span>
              </button>
            )}
          </section>
        ) : (
          <section className={styles.list} aria-label="All listings">
            {filteredProducts.map((product) => {
              const cover = product.images?.[0];
              const imageCount = product.images?.length || 0;
              const isInStore = product.status === "available";
              const stockWarning = !FILTERS.low.matches(product)
                ? null
                : product.stock > 0
                  ? "Low stock"
                  : "Out of stock";

              return (
                <article
                  key={product.id}
                  className={`${styles.rowCard} ${
                    isInStore ? "" : styles.rowCardSold
                  }`}
                >
                  <div className={styles.rowMain}>
                    <div className={styles.thumbWrap}>
                      <div className={styles.thumb}>
                        <ProductImage
                          src={cover?.url}
                          alt={cover?.alt || product.title}
                          fill
                          sizes="76px"
                        />
                      </div>
                      {imageCount > 1 ? (
                        <span className={styles.imageCountBadge}>
                          {imageCount} imgs
                        </span>
                      ) : null}
                    </div>

                    <div className={styles.infoCol}>
                      <div className={styles.titleRow}>
                        {product.status === "draft" ? (
                          <h2 className={styles.itemTitle}>{product.title}</h2>
                        ) : (
                          <h2 className={styles.itemTitle}>
                            <Link
                              href={`/products/${product.slug}`}
                              className={styles.itemLink}
                            >
                              {product.title}
                            </Link>
                          </h2>
                        )}

                        {stockWarning ? (
                          <span className={styles.statusPill}>
                            <span
                              className={styles.accentDot}
                              aria-hidden="true"
                            />
                            {stockWarning}
                          </span>
                        ) : null}
                      </div>

                      <div className={styles.metaRow}>
                        <span className={styles.price}>
                          {priceLabel(product)}
                        </span>
                        <span className={styles.metaDivider} aria-hidden="true">
                          ·
                        </span>
                        <span className={styles.stockText}>
                          {isUnlimitedStock(product.stock)
                            ? "Service (unlimited)"
                            : `${product.stock} in stock`}
                          {product.variants.length > 0
                            ? ` · ${product.variants.length} ${
                                product.variants.length === 1
                                  ? "option"
                                  : "options"
                              }`
                            : ""}
                        </span>
                        <span className={styles.metaDivider} aria-hidden="true">
                          ·
                        </span>
                        <span className={styles.slugText}>/{product.slug}</span>
                      </div>

                      {product.tags?.length ? (
                        <div className={styles.tagRow}>
                          {product.tags.map((tag) => (
                            <span key={tag} className={styles.tagPill}>
                              {tag}
                            </span>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  </div>

                  <div className={styles.rowActions}>
                    <StatusSelect
                      status={product.status}
                      onChange={(status) => handleStatusChange(product, status)}
                      aria-label={`Status of ${product.title}`}
                      disabled={savingIds[product.id]}
                    />

                    <button
                      type="button"
                      className={styles.editBtn}
                      onClick={() => openDuplicate(product)}
                      aria-label={`Duplicate ${product.title}`}
                    >
                      <CopyIcon size={16} />
                      <span>Duplicate</span>
                    </button>

                    <button
                      type="button"
                      className={styles.editBtn}
                      onClick={() => openEditEditor(product)}
                    >
                      <EditIcon size={16} />
                      <span>Edit</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </main>

      <Footer />

      <BackToTop />

      {editorState.open ? (
        <ProductFormEditor
          key={editorState.product?.id || "new-listing"}
          product={editorState.product}
          existingTags={allExistingTags}
          allProducts={products}
          onClose={closeEditor}
          onSaved={handleSaved}
          onDeleted={handleDeleted}
        />
      ) : null}
    </div>
  );
}
