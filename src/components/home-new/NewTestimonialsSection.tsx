"use client";

import React, { useState, useEffect } from "react";
import styles from "./NewTestimonialsSection.module.css";

interface TestimonialItem {
  id: number;
  name: string;
  role: string;
  rating: number;
  quote: string;
  avatarColor: string;
}

const EXISTING_TESTIMONIALS: TestimonialItem[] = [
  {
    id: 1,
    name: "Rajesh Kannan",
    role: "Founder, AutoSpa Detailing Studio • Coimbatore",
    rating: 5,
    quote: "We purchased 3 units of the TUQO HW2000 140 Bar High Pressure Washer for our detailing workshop. The continuous pressure output, brass pump durability, and build quality are exceptional.",
    avatarColor: "#132c66",
  },
  {
    id: 2,
    name: "Vikramaditya Sharma",
    role: "Owner, Apex Auto Garage • Delhi NCR",
    rating: 5,
    quote: "The cordless pressure washer CDW400 and foam cannon attachments completely transformed our doorstep detailing service. Fast 48h dispatch, 100% genuine spares, and awesome support!",
    avatarColor: "#0096c7",
  },
  {
    id: 3,
    name: "Manoj Prabhakar",
    role: "Lead Contractor, Precision Woodworks • Bengaluru",
    rating: 5,
    quote: "Ordered the miter saw and direct-drive air compressor. Machine precision is top tier, with very low vibration and quiet motor cooling. Delivered with rock-solid protective packaging.",
    avatarColor: "#0f766e",
  },
  {
    id: 4,
    name: "Ankit Deshmukh",
    role: "Detailing Specialist, SpeedShine Care • Pune",
    rating: 5,
    quote: "Skill Store is our single source for high-pressure hoses, nozzles, and quick couplers. Finding genuine replacement parts was always a headache until we discovered Skill Store.",
    avatarColor: "#7c3aed",
  },
  {
    id: 5,
    name: "Suresh Sundaram",
    role: "Chief Engineer, Sundaram Engineering • Chennai",
    rating: 5,
    quote: "Heavy-duty machinery at very honest prices. The technical team guided us with exact pressure specs and nozzle sizing. Truly professional after-sales service and unmatched reliability.",
    avatarColor: "#b45309",
  },
];

export default function NewTestimonialsSection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const total = EXISTING_TESTIMONIALS.length;

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % total);
    }, 5000);
    return () => clearInterval(timer);
  }, [total]);

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + total) % total);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % total);
  };

  const firstItem = EXISTING_TESTIMONIALS[activeIndex];
  const secondItem = EXISTING_TESTIMONIALS[(activeIndex + 1) % total];

  return (
    <section className={styles.testimonialsSection}>
      <div className="container">
        <div className={styles.headerCenter}>
          <h2 className={styles.sectionTitle}>What Our Customers Say</h2>
          <div className={styles.yellowBar}></div>
        </div>

        <div className={styles.carouselRow}>
          <button
            type="button"
            onClick={handlePrev}
            className={styles.arrowBtn}
            aria-label="Previous testimonials"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>

          <div className={styles.cardsPair}>
            {[firstItem, secondItem].map((item, idx) => (
              <div
                key={`${item.id}-${idx}`}
                className={`${styles.testimonialCard} ${idx === 1 ? styles.secondCard : ""}`}
              >
                <div className={styles.cardHeader}>
                  <div className={styles.avatar} style={{ backgroundColor: item.avatarColor }}>
                    {item.name
                      .split(" ")
                      .map((n) => n[0])
                      .join("")}
                  </div>
                  <div>
                    <h3 className={styles.authorName}>{item.name}</h3>
                    <div className={styles.starsRow} aria-label={`${item.rating} out of 5 stars`}>
                      {[...Array(item.rating)].map((_, s) => (
                        <svg key={s} width="14" height="14" viewBox="0 0 24 24" fill="#ffd300" stroke="#ffd300">
                          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                        </svg>
                      ))}
                    </div>
                  </div>
                </div>
                <p className={styles.quoteText}>&ldquo;{item.quote}&rdquo;</p>
                <span className={styles.authorRole}>{item.role}</span>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={handleNext}
            className={styles.arrowBtn}
            aria-label="Next testimonials"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </button>
        </div>

        <div className={styles.dotsRow}>
          {EXISTING_TESTIMONIALS.map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={`${styles.dot} ${idx === activeIndex ? styles.activeDot : ""}`}
              aria-label={`Show testimonial ${idx + 1}`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
