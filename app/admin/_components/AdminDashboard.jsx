"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import BackToTop from "@/components/BackToTop";
import Footer from "@/components/Footer";
import {
  AlertCircleIcon,
  CloseIcon,
  EditIcon,
  PlusIcon,
} from "@/components/Icons";
import ProductImage from "@/components/ProductImage";
import { isUnlimitedStock } from "@/lib/constants";
import { formatMoney } from "@/lib/money";
import { toggleProductSoldAction } from "../actions";
import AdminNavbar from "./AdminNavbar";
import ProductFormEditor from "./ProductFormEditor";
import styles from "./AdminDashboard.module.css";

export default function AdminDashboard({ initialProducts = [] }) {
  const [prevInitialProducts, setPrevInitialProducts] = useState(initialProducts);
  const [products, setProducts] = useState(initialProducts);
  const [filter, setFilter] = useState("all"); // 'all' | 'available' | 'sold'
  const [searchQuery, setSearchQuery] = useState("");
  const [editorState, setEditorState] = useState({
    open: false,
    product: null,
  });
  const [togglingIds, setTogglingIds] = useState({});
  const [actionError, setActionError] = useState("");
  const [toast, setToast] = useState(null);

  if (prevInitialProducts !== initialProducts) {
    setPrevInitialProducts(initialProducts);
    setProducts(initialProducts);
  }

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const allExistingTags = useMemo(() => {
    const set = new Set();
    for (const item of products) {
      for (const tag of item.tags || []) {
        if (tag) set.add(tag);
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [products]);

  const counts = useMemo(() => {
    let available = 0;
    let sold = 0;
    for (const item of products) {
      const isSold = !item.isActive || Number(item.stock) <= 0;
      if (isSold) sold += 1;
      else available += 1;
    }
    return { total: products.length, available, sold };
  }, [products]);

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return products.filter((item) => {
      const isSold = !item.isActive || Number(item.stock) <= 0;
      if (filter === "available" && isSold) return false;
      if (filter === "sold" && !isSold) return false;
      if (!query) return true;

      const haystack = [
        item.title,
        item.slug,
        ...(item.tags || []),
      ]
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
    setToast({
      message:
        mode === "edit"
          ? `Saved changes to "${savedProduct.title}".`
          : `Added "${savedProduct.title}" to the store.`,
    });
  }

  function handleDeleted(deletedId, deletedTitle) {
    setProducts((prev) => prev.filter((item) => item.id !== deletedId));
    closeEditor();
    setToast({
      message: `Deleted "${deletedTitle}".`,
    });
  }

  async function handleToggleSold(product) {
    const isCurrentlySold = !product.isActive || Number(product.stock) <= 0;
    const nextMarkSold = !isCurrentlySold;

    setActionError("");
    setTogglingIds((prev) => ({ ...prev, [product.id]: true }));

    try {
      const result = await toggleProductSoldAction(product.id, nextMarkSold);
      if (!result?.ok) {
        setActionError(result?.error || "Could not update listing status.");
        return;
      }

      setProducts((prev) =>
        prev.map((item) => (item.id === product.id ? result.product : item))
      );
      setToast({
        message: nextMarkSold
          ? `Marked "${product.title}" as sold.`
          : `Marked "${product.title}" as available.`,
      });
    } catch {
      setActionError("Unexpected error while updating listing status.");
    } finally {
      setTogglingIds((prev) => {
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
        <section className={styles.overviewCard} aria-label="Inventory overview">
          <div className={styles.overviewTop}>
            <div className={styles.overviewCopy}>
              <span className={styles.eyebrow}>
                <span className={styles.accentDot} aria-hidden="true" />
                <span>Admin Studio</span>
              </span>
              <h1 className={styles.title}>Listings Manager</h1>
              <p className={styles.subtitle}>
                Add, edit, preview, or mark listings sold. Changes
                show on the storefront as soon as you save.
              </p>
            </div>

            <div className={styles.statsRow}>
              <span className={styles.statPill}>
                <span className={styles.statValue}>{counts.total}</span>
                <span>Total</span>
              </span>
              <span className={styles.statPill}>
                <span className={styles.accentDot} aria-hidden="true" />
                <span className={styles.statValue}>{counts.available}</span>
                <span>Available</span>
              </span>
              <span className={styles.statPill}>
                <span className={styles.statValue}>{counts.sold}</span>
                <span>Sold</span>
              </span>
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
              {[
                { id: "all", label: `All (${counts.total})` },
                { id: "available", label: `Available (${counts.available})` },
                { id: "sold", label: `Sold (${counts.sold})` },
              ].map((tab) => {
                const active = filter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    className={`${styles.segmentBtn} ${
                      active ? styles.segmentBtnActive : ""
                    }`}
                    onClick={() => setFilter(tab.id)}
                  >
                    {tab.label}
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
              const stockNum = Number(product.stock);
              const isService = isUnlimitedStock(stockNum);
              const isSold = !product.isActive || stockNum <= 0;
              const isToggling = Boolean(togglingIds[product.id]);

              const stockLabel = isService
                ? "Service (unlimited)"
                : stockNum <= 0
                  ? "0 in stock"
                  : `${stockNum} in stock`;

              return (
                <article
                  key={product.id}
                  className={`${styles.rowCard} ${
                    isSold ? styles.rowCardSold : ""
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
                        {isSold ? (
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

                        <span className={styles.statusPill}>
                          {!isSold ? (
                            <span
                              className={styles.accentDot}
                              aria-hidden="true"
                            />
                          ) : null}
                          <span>{isSold ? "Sold" : "Available"}</span>
                        </span>
                      </div>

                      <div className={styles.metaRow}>
                        <span className={styles.price}>
                          {formatMoney(product.priceMinor)}
                        </span>
                        <span className={styles.metaDivider} aria-hidden="true">
                          ·
                        </span>
                        <span className={styles.stockText}>{stockLabel}</span>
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
                    <div className={styles.soldControl}>
                      <span
                        id={`sold-label-${product.id}`}
                        className={styles.soldLabel}
                      >
                        Mark sold
                      </span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={isSold}
                        aria-labelledby={`sold-label-${product.id}`}
                        className={styles.toggle}
                        onClick={() => handleToggleSold(product)}
                        disabled={isToggling}
                      />
                    </div>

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

      {toast ? (
        <div className={styles.toast} role="status" aria-live="polite">
          <span className={styles.accentDot} aria-hidden="true" />
          <span className={styles.toastText}>{toast.message}</span>
          <button
            type="button"
            className={styles.toastClose}
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
          >
            <CloseIcon size={14} />
          </button>
        </div>
      ) : null}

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
