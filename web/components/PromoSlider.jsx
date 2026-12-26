"use client";

import Link from "next/link";
import { hrefFor } from "../lib/routes.js";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";

const seconds = 5;
const reducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** Promotion pictures that change on their own. Pauses while the visitor is reading or using it. */
export function PromoSlider({ slides }) {
  const [position, setPosition] = useState(0);
  // The server cannot ask the browser, so every page starts as "playing". The browser corrects it just after loading.
  const [playing, setPlaying] = useState(true);
  const [held, setHeld] = useState(false);
  const touchStart = useRef(null);
  const count = slides.length;
  // Staff can remove slides while the page is open.
  const current = position % count;
  const go = (step) => setPosition((current + step + count) % count);

  // People who asked their device for less motion get a paused slider.
  useEffect(() => {
    if (reducedMotion()) setPlaying(false);
  }, []);

  useEffect(() => {
    if (!playing || held || count < 2) return undefined;
    const timer = setTimeout(() => setPosition((current + 1) % count), seconds * 1000);
    return () => clearTimeout(timer);
  }, [playing, held, current, count]);

  function swipe(event) {
    const distance = event.changedTouches[0].clientX - touchStart.current;
    if (Math.abs(distance) > 40) go(distance < 0 ? 1 : -1);
  }

  return (
    <section
      className="promo-slider"
      aria-roledescription="carousel"
      aria-label="Offers and new products"
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
      onTouchStart={(event) => (touchStart.current = event.touches[0].clientX)}
      onTouchEnd={swipe}
    >
      {slides.map((slide, index) => (
        <Link
          key={slide.id}
          className={index === current ? "promo-slide showing" : "promo-slide"}
          href={hrefFor(slide.section ? `shop/${slide.section}` : "shop")}
        >
          <img src={slide.imageUrl} alt="" />
          <span className="promo-text">
            <b>{slide.label}</b>
            <strong>{slide.title}</strong>
            {slide.text && <span>{slide.text}</span>}
          </span>
        </Link>
      ))}
      {count > 1 && (
        <div className="promo-controls">
          <button type="button" aria-label="Previous slide" onClick={() => go(-1)}>
            <ChevronLeft size={18} />
          </button>
          {slides.map((slide, index) => (
            <button
              key={slide.id}
              type="button"
              className="promo-dot"
              aria-label={`Show slide ${index + 1}: ${slide.title}`}
              aria-current={index === current}
              onClick={() => setPosition(index)}
            />
          ))}
          <button type="button" aria-label="Next slide" onClick={() => go(1)}>
            <ChevronRight size={18} />
          </button>
          <button
            type="button"
            aria-label={playing ? "Pause slides" : "Play slides"}
            onClick={() => setPlaying(!playing)}
          >
            {playing ? <Pause size={15} /> : <Play size={15} />}
          </button>
        </div>
      )}
    </section>
  );
}
