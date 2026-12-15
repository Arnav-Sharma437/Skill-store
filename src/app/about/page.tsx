"use client";

import React from "react";
import Link from "next/link";
import NewHomeHeader from "@/components/home-new/NewHomeHeader";
import NewBenefitsStrip from "@/components/home-new/NewBenefitsStrip";
import NewContactStrip from "@/components/home-new/NewContactStrip";
import NewFooter from "@/components/home-new/NewFooter";
import homeStyles from "../home-new/HomeNew.module.css";
import styles from "./AboutPage.module.css";

export default function AboutPage() {
  return (
    <div className={homeStyles.homeNewScope}>
      <NewHomeHeader />

      <main className={styles.main}>
        {/* Breadcrumb */}
        <div className={styles.breadcrumbBar}>
          <div className="container">
            <div className={styles.breadcrumbContent}>
              <Link href="/">HOME</Link>
              <span className={styles.separator}>/</span>
              <span className={styles.activeCrumb}>ABOUT US</span>
            </div>
          </div>
        </div>

        {/* Hero Banner Header */}
        <section className={styles.heroSection}>
          <div className="container">
            <div className={styles.heroCard}>
              <span className={styles.estBadge}>ESTD. 1995 &bull; COIMBATORE, INDIA</span>
              <h1 className={styles.bannerTitle}>About Skill Store</h1>
              <div className={styles.yellowBar}></div>
              <p className={styles.bannerSubtitle}>
                India&apos;s trusted destination for high-performance cleaning equipment, pressure washers, power tools, and genuine spare parts.
              </p>
            </div>
          </div>
        </section>

        {/* Main Content Layout */}
        <section className={styles.contentSection}>
          <div className="container">
            <div className={styles.contentLayout}>
              {/* Left Column: Journey & Core Values */}
              <div className={styles.visualColumn}>
                <div className={styles.storyCard}>
                  <div className={styles.yearBadge}>30+ YEARS OF TRUST</div>
                  <h2>Our Journey</h2>
                  <p>
                    From a small local shop to India&apos;s leading hand, power, and cleaning equipment supplier, Skill Store has evolved into a full-scale online platform built to serve professionals and workshops across the country.
                  </p>
                  <div className={styles.divider}></div>
                  <div className={styles.statsRow}>
                    <div className={styles.statBox}>
                      <strong>30+</strong>
                      <span>Years Experience</span>
                    </div>
                    <div className={styles.statBox}>
                      <strong>100%</strong>
                      <span>Genuine Products</span>
                    </div>
                    <div className={styles.statBox}>
                      <strong>50K+</strong>
                      <span>Happy Customers</span>
                    </div>
                  </div>
                </div>

                {/* Core Values Grid */}
                <div className={styles.valuesGrid}>
                  <div className={styles.valueCard}>
                    <span className={styles.valueIcon}>✓</span>
                    <strong>Quality</strong>
                  </div>
                  <div className={styles.valueCard}>
                    <span className={styles.valueIcon}>✓</span>
                    <strong>Reliability</strong>
                  </div>
                  <div className={styles.valueCard}>
                    <span className={styles.valueIcon}>✓</span>
                    <strong>Performance</strong>
                  </div>
                  <div className={styles.valueCard}>
                    <span className={styles.valueIcon}>✓</span>
                    <strong>Service &amp; Spares</strong>
                  </div>
                </div>
              </div>

              {/* Right Column: Who We Are / Mission / Promise */}
              <div className={styles.textColumn}>
                <div className={styles.textBlock}>
                  <div className={styles.blockAccent}></div>
                  <h3>Who We Are</h3>
                  <p>
                    Welcome to Skill Store, a trusted name in machine tools and cleaning equipment since 1995. Discover a diverse range of high-quality equipment—from high-pressure washers and vacuum cleaners to cordless power tools, foam cannons, and genuine accessories. Our commitment to precision and quality sets us apart, providing superior products and outstanding service.
                  </p>
                </div>

                <div className={styles.textBlock}>
                  <div className={styles.blockAccent}></div>
                  <h3>Our Mission</h3>
                  <p>
                    Skill Store aims to meet international standards, ensuring customer satisfaction in quality, cost, performance, safety, and reliability. Our mission involves fostering teamwork, nurturing technical expertise, and delivering premium equipment with pace, pride, and passion.
                  </p>
                </div>

                <div className={styles.textBlock}>
                  <div className={styles.blockAccent}></div>
                  <h3>Our Promise</h3>
                  <p>
                    Explore our online catalog for equipment that empowers your automotive detailing studio, industrial workshop, or home maintenance projects. We guarantee genuine brand-backed products, transparent pricing, and dedicated spare parts &amp; after-sales support across India.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <NewBenefitsStrip />
        <NewContactStrip />
      </main>

      <NewFooter />
    </div>
  );
}
