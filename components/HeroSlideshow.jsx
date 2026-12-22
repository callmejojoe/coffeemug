"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { HERO_SLIDES } from "@/lib/hero-slides";
import { ArrowLeftIcon, ArrowRightIcon, ExternalLinkIcon } from "./Icons";
import styles from "./HeroSlideshow.module.css";

export default function HeroSlideshow() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const total = HERO_SLIDES.length;
  const current = HERO_SLIDES[index] || HERO_SLIDES[0];

  useEffect(() => {
    if (paused || total <= 1) return;
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced) return;

    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % total);
    }, 5000);

    return () => window.clearInterval(timer);
  }, [paused, total]);

  function goPrev() {
    setIndex((prev) => (prev - 1 + total) % total);
  }

  function goNext() {
    setIndex((prev) => (prev + 1) % total);
  }

  return (
    <section className={styles.heroCard} aria-label="CoffeeMug introduction">
      <div className={styles.copyCol}>
        <span className={styles.eyebrow}>
          <span className={styles.accentDot} aria-hidden="true" />
          Storefront &amp; Services
        </span>

        <h1 className={styles.title}>CoffeeMug</h1>

        <p className={styles.description}>
          CoffeeMug is a store page for coffee (go figure). Services I offer and
          stuff I wanna sell are available for your perusal below.
        </p>

        {/* Update href once the blog post URL is published */}
        <a
          href="https://coffeex86.netlify.app"
          target="_blank"
          rel="noopener noreferrer"
          className={styles.primaryBtn}
        >
          <span>Learn how this was made</span>
          <ExternalLinkIcon size={16} />
        </a>
      </div>

      <div
        className={styles.slideWell}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocusCapture={() => setPaused(true)}
        onBlurCapture={() => setPaused(false)}
        aria-roledescription="carousel"
        aria-label="Featured showcase slideshow"
      >
        <div className={styles.stage}>
          {current ? (
            <Image
              key={current.id}
              src={current.src}
              alt={current.alt}
              fill
              sizes="(max-width: 860px) 90vw, 480px"
              preload
              className={styles.slideImg}
            />
          ) : null}
        </div>

        <div className={styles.slideFooter}>
          <div className={styles.captionGroup}>
            <span className={styles.slideLabel}>{current?.label}</span>
            <span className={styles.slideCaption}>{current?.caption}</span>
          </div>

          {total > 1 ? (
            <div className={styles.slideControls}>
              <button
                type="button"
                className={styles.iconBtn}
                onClick={goPrev}
                aria-label="Previous slide"
              >
                <ArrowLeftIcon size={18} />
              </button>
              <button
                type="button"
                className={styles.iconBtn}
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
            {HERO_SLIDES.map((slide, slideIndex) => {
              const active = slideIndex === index;
              return (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={`Show slide ${slideIndex + 1}: ${slide.label}`}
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
    </section>
  );
}
