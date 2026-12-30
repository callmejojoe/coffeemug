"use client";

import { useEffect, useRef, useState } from "react";
import { isVideoUrl } from "@/lib/images";
import { useSwipe } from "@/lib/use-swipe";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ExternalLinkIcon,
  PauseIcon,
  PlayIcon,
} from "./Icons";
import { useSettings } from "./SettingsProvider";
import StoreImage from "./StoreImage";
import styles from "./HeroSlideshow.module.css";

export default function HeroSlideshow() {
  const { storeName, bio, slides, heroLinkLabel, heroLinkUrl } = useSettings();
  const [index, setIndex] = useState(0);
  const [isHeld, setIsHeld] = useState(false); // while hovered or focused
  const [isPaused, setIsPaused] = useState(false); // by the pause button
  const paused = isHeld || isPaused;
  const videoRef = useRef(null);
  // A video that didn't start by itself, which gets a play button.
  const [stoppedUrl, setStoppedUrl] = useState("");

  const total = slides.length;
  const current = slides[index] || slides[0];
  const isVideo = isVideoUrl(current?.url);

  useEffect(() => {
    // Videos move on when they finish, not on this timer.
    if (paused || isVideo || total <= 1) return;
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced) return;

    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % total);
    }, 5000);

    return () => window.clearInterval(timer);
  }, [paused, isVideo, total]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const started = prefersReduced ? Promise.reject() : video.play();
    started.catch(() => setStoppedUrl(current.url));
  }, [current?.url]);

  function togglePause() {
    setIsPaused(!isPaused);
    if (isPaused) videoRef.current?.play().catch(() => {});
    else videoRef.current?.pause();
  }

  function handleVideoEnded() {
    if (total > 1 && !paused) {
      goNext();
    } else {
      videoRef.current?.play().catch(() => {});
    }
  }

  function goPrev() {
    setIndex((prev) => (prev - 1 + total) % total);
  }

  function goNext() {
    setIndex((prev) => (prev + 1) % total);
  }

  const swipe = useSwipe((step) => (step > 0 ? goNext() : goPrev()));

  return (
    <section
      className={`${styles.heroCard} ${total > 0 ? styles.heroCardSplit : ""}`}
      aria-label={`${storeName} introduction`}
    >
      <div className={styles.copyCol}>
        <span className={styles.eyebrow}>
          <span className={styles.accentDot} aria-hidden="true" />
          Storefront &amp; Services
        </span>

        <h1 className={styles.title}>{storeName}</h1>

        {bio ? <p className={styles.description}>{bio}</p> : null}

        {heroLinkLabel && heroLinkUrl ? (
          <a
            href={heroLinkUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.primaryBtn}
          >
            <span>{heroLinkLabel}</span>
            <ExternalLinkIcon size={16} />
          </a>
        ) : null}
      </div>

      {total > 0 ? (
        <div
          className={styles.slideWell}
          onMouseEnter={() => setIsHeld(true)}
          onMouseLeave={() => setIsHeld(false)}
          onFocusCapture={() => setIsHeld(true)}
          onBlurCapture={() => setIsHeld(false)}
          aria-roledescription="carousel"
          aria-label="Featured showcase slideshow"
        >
          <div className={styles.stage} {...(total > 1 ? swipe : {})}>
            {isVideo ? (
              <video
                key={current.url}
                ref={videoRef}
                src={current.url}
                aria-label={current.alt || current.label || undefined}
                className={styles.slideVideo}
                muted
                playsInline
                preload="metadata"
                onPlay={() => setStoppedUrl("")}
                onEnded={handleVideoEnded}
                onError={() => {
                  if (total > 1) goNext();
                }}
              />
            ) : (
              <StoreImage
                key={current.url}
                src={current.url}
                alt={current.alt}
                fill
                sizes="(max-width: 860px) 90vw, 480px"
                preload
                className={styles.slideImg}
              />
            )}
            {isVideo && stoppedUrl === current.url ? (
              <button
                type="button"
                className={`${styles.iconBtn} ${styles.playBtn}`}
                onClick={() => {
                  setIsPaused(false);
                  videoRef.current?.play().catch(() => {});
                }}
                aria-label="Play video"
              >
                <PlayIcon size={18} />
              </button>
            ) : null}
          </div>

          <div className={styles.slideFooter}>
            <div className={styles.captionGroup}>
              <span className={styles.slideLabel}>{current.label}</span>
              <span className={styles.slideCaption}>{current.caption}</span>
            </div>

            {total > 1 ? (
              <div className={styles.slideControls}>
                <button
                  type="button"
                  className={`${styles.iconBtn} ${styles.arrowBtn}`}
                  onClick={goPrev}
                  aria-label="Previous slide"
                >
                  <ArrowLeftIcon size={18} />
                </button>
                <button
                  type="button"
                  className={styles.iconBtn}
                  onClick={togglePause}
                  aria-label={isPaused ? "Play slideshow" : "Pause slideshow"}
                >
                  {isPaused ? <PlayIcon size={18} /> : <PauseIcon size={18} />}
                </button>
                <button
                  type="button"
                  className={`${styles.iconBtn} ${styles.arrowBtn}`}
                  onClick={goNext}
                  aria-label="Next slide"
                >
                  <ArrowRightIcon size={18} />
                </button>
              </div>
            ) : null}
          </div>

          {total > 1 ? (
            <div className={styles.dots} role="tablist" aria-label="Slide selector">
              {slides.map((slide, slideIndex) => {
                const active = slideIndex === index;
                return (
                  <button
                    key={`${slide.url}-${slideIndex}`}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-label={`Show slide ${slideIndex + 1}${
                      slide.label ? `: ${slide.label}` : ""
                    }`}
                    className={styles.dotBtn}
                    onClick={() => setIndex(slideIndex)}
                  >
                    <span
                      className={`${styles.dot} ${active ? styles.dotActive : ""}`}
                    />
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
