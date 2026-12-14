"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { HERO_SLIDES, HeroSlide } from "@/data/home";
import { optimizeHeroBanner } from "@/lib/imageOptimization";
import styles from "./NewHeroSlider.module.css";

export default function NewHeroSlider() {
  const [slides, setSlides] = useState<HeroSlide[]>(HERO_SLIDES);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const slideInterval = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    let isMounted = true;
    async function loadBanners() {
      try {
        const res = await fetch(`/api/banners?_t=${Date.now()}`, { cache: "no-store" });
        if (res.ok) {
          const json = await res.json();
          if (json.success && Array.isArray(json.data) && json.data.length > 0) {
            const dbSlides: HeroSlide[] = json.data
              .map((b: { id: string; imageUrl: string; mobileImageUrl?: string; link?: string }) => ({
                id: b.id,
                imageUrl: b.imageUrl ? b.imageUrl.trim() : "",
                mobileImageUrl: b.mobileImageUrl ? b.mobileImageUrl.trim() : "",
                link: b.link ? b.link.trim() : "/search",
              }))
              .filter((b: HeroSlide) => Boolean(b.imageUrl));

            if (isMounted && dbSlides.length > 0) {
              setSlides(dbSlides);
              setCurrentSlide(0);
            }
          }
        }
      } catch {
        // Keep fallback HERO_SLIDES
      }
    }
    loadBanners();
    return () => {
      isMounted = false;
    };
  }, []);

  const nextSlide = useCallback(() => {
    setCurrentSlide((prev) => (prev >= slides.length - 1 ? 0 : prev + 1));
  }, [slides.length]);

  const prevSlide = useCallback(() => {
    setCurrentSlide((prev) => (prev <= 0 ? slides.length - 1 : prev - 1));
  }, [slides.length]);

  useEffect(() => {
    if (!isPaused && slides.length > 1) {
      slideInterval.current = setInterval(nextSlide, 6000);
    }
    return () => {
      if (slideInterval.current) clearInterval(slideInterval.current);
    };
  }, [isPaused, nextSlide, slides.length]);

  if (slides.length === 0) return null;

  return (
    <section
      className={styles.heroSection}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      aria-label="Hero Banner Slider"
    >
      <div className="container">
        <div className={styles.sliderFrame}>
          <div
            className={styles.slidesTrack}
            style={{ transform: `translateX(-${currentSlide * 100}%)` }}
          >
            {slides.map((slide, idx) => (
              <Link
                key={slide.id || idx}
                href={slide.link || "/search"}
                className={styles.slideItem}
              >
                <Image
                  src={optimizeHeroBanner(slide.imageUrl)}
                  alt={`Skill Store Featured Banner ${idx + 1}`}
                  width={1440}
                  height={480}
                  priority={idx === 0}
                  className={styles.desktopBannerImg}
                />
                <Image
                  src={optimizeHeroBanner(slide.mobileImageUrl || slide.imageUrl)}
                  alt={`Skill Store Featured Banner ${idx + 1}`}
                  width={800}
                  height={450}
                  priority={idx === 0}
                  className={styles.mobileBannerImg}
                />
              </Link>
            ))}
          </div>

          {slides.length > 1 && (
            <>
              <button
                type="button"
                onClick={prevSlide}
                className={`${styles.arrowBtn} ${styles.arrowLeft}`}
                aria-label="Previous Banner"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6">
                  <polyline points="15 18 9 12 15 6" />
                </svg>
              </button>
              <button
                type="button"
                onClick={nextSlide}
                className={`${styles.arrowBtn} ${styles.arrowRight}`}
                aria-label="Next Banner"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6">
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              </button>

              <div className={styles.dotsRow}>
                {slides.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setCurrentSlide(idx)}
                    className={`${styles.dot} ${idx === currentSlide ? styles.activeDot : ""}`}
                    aria-label={`Go to slide ${idx + 1}`}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
