"use client";

import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useSwipe } from "@/lib/use-swipe";
import Dialog from "./Dialog";
import { ArrowLeftIcon, ArrowRightIcon, CloseIcon } from "./Icons";
import ProductImage from "./ProductImage";
import styles from "./ProductGallery.module.css";

function Arrows({ onMove }) {
  return (
    <div className={styles.arrows}>
      <button
        type="button"
        className={styles.roundBtn}
        onClick={() => onMove(-1)}
        aria-label="Previous image"
      >
        <ArrowLeftIcon size={16} />
      </button>
      <button
        type="button"
        className={styles.roundBtn}
        onClick={() => onMove(1)}
        aria-label="Next image"
      >
        <ArrowRightIcon size={16} />
      </button>
    </div>
  );
}

// One photo filling the screen. Tapping it zooms in on that spot; once zoomed,
// dragging or scrolling moves around it.
function ZoomDialog({ image, title, counter, onMove, onClose }) {
  const stage = useRef(null);
  const [focus, setFocus] = useState(null); // null, or { x, y } from 0 to 1
  const swipe = useSwipe((step) => onMove?.(step));

  useLayoutEffect(() => {
    if (!focus) return;
    const { scrollWidth, scrollHeight, clientWidth, clientHeight } =
      stage.current;
    stage.current.scrollTo({
      left: focus.x * scrollWidth - clientWidth / 2,
      top: focus.y * scrollHeight - clientHeight / 2,
      behavior: "instant",
    });
  }, [focus]);

  return (
    <Dialog
      onClose={onClose}
      className={styles.zoom}
      aria-label={`Photo of ${title}`}
    >
      <div className={styles.row}>
        {counter}
        <div className={styles.arrows}>
          {onMove ? <Arrows onMove={onMove} /> : null}
          <button
            type="button"
            className={styles.roundBtn}
            onClick={onClose}
            aria-label="Close photo"
          >
            <CloseIcon size={18} />
          </button>
        </div>
      </div>

      <div ref={stage} className={styles.zoomStage} {...(focus ? {} : swipe)}>
        <button
          type="button"
          className={`${styles.zoomPhoto} ${focus ? styles.zoomPhotoIn : ""}`}
          aria-label={focus ? "Zoom out" : "Zoom in"}
          onClick={(event) => {
            const box = event.currentTarget.getBoundingClientRect();
            // A key press has no position, so zoom to the middle.
            const isPointer = event.detail > 0;
            setFocus(
              focus
                ? null
                : {
                    x: isPointer ? (event.clientX - box.left) / box.width : 0.5,
                    y: isPointer ? (event.clientY - box.top) / box.height : 0.5,
                  }
            );
          }}
        >
          <ProductImage
            src={image.url}
            alt={image.alt || title}
            fill
            sizes="200vw"
            className={styles.zoomFrame}
          />
        </button>
      </div>
    </Dialog>
  );
}

// images: [{ url, alt }]. arrowKeys makes the left and right keys work without
// focusing the gallery first, for use inside a dialog.
export default function ProductGallery({
  images,
  title,
  sizes,
  preload = false,
  arrowKeys = false,
}) {
  const [chosenIndex, setIndex] = useState(0);
  const [isZoomOpen, setIsZoomOpen] = useState(false);
  const total = images.length;
  const index = Math.min(chosenIndex, Math.max(0, total - 1));
  const image = images[index];
  const hasMany = total > 1;

  function move(step) {
    if (hasMany) setIndex((index + step + total) % total);
  }

  const swipe = useSwipe(move);
  const handleKey = useEffectEvent((event) => {
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName)) return;
    if (event.key === "ArrowLeft") move(-1);
    if (event.key === "ArrowRight") move(1);
  });

  const listensForKeys = arrowKeys || isZoomOpen;
  useEffect(() => {
    if (!listensForKeys) return;
    const onKeyDown = (event) => handleKey(event);
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [listensForKeys]);

  if (!image) {
    return <ProductImage src="" alt={title} sizes={sizes} />;
  }

  const counter = (
    <span className={styles.counter}>
      {index + 1} / {total}
    </span>
  );

  return (
    <div className={styles.gallery}>
      <button
        type="button"
        className={styles.photo}
        onClick={() => setIsZoomOpen(true)}
        aria-label={`View photo ${index + 1} of ${title} full screen`}
        {...swipe}
      >
        <ProductImage
          src={image.url}
          alt={image.alt || title}
          sizes={sizes}
          preload={preload}
        />
      </button>

      {hasMany ? (
        <>
          <div className={styles.row}>
            {counter}
            <Arrows onMove={move} />
          </div>

          <div
            className={styles.thumbs}
            role="group"
            aria-label="Product images"
          >
            {images.map((thumb, i) => (
              <button
                key={`${thumb.url}-${i}`}
                type="button"
                className={`${styles.thumbBtn} ${
                  i === index ? styles.thumbBtnActive : ""
                }`}
                onClick={() => setIndex(i)}
                aria-label={`View image ${i + 1}`}
                aria-pressed={i === index}
              >
                <ProductImage
                  src={thumb.url}
                  alt=""
                  fill
                  sizes="64px"
                  className={styles.thumbFrame}
                />
              </button>
            ))}
          </div>
        </>
      ) : null}

      {isZoomOpen ? (
        <ZoomDialog
          key={image.url}
          image={image}
          title={title}
          counter={hasMany ? counter : <span />}
          onMove={hasMany ? move : null}
          onClose={() => setIsZoomOpen(false)}
        />
      ) : null}
    </div>
  );
}
