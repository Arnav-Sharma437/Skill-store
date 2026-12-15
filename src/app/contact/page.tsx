"use client";

import React from "react";
import Link from "next/link";
import NewHomeHeader from "@/components/home-new/NewHomeHeader";
import NewFooter from "@/components/home-new/NewFooter";
import homeStyles from "../home-new/HomeNew.module.css";
import styles from "./ContactPage.module.css";

export default function ContactPage() {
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
              <span className={styles.activeCrumb}>CONTACT US</span>
            </div>
          </div>
        </div>

        {/* Hero Banner */}
        <section className={styles.heroSection}>
          <div className="container">
            <div className={styles.heroCard}>
              <span className={styles.topBadge}>WE&apos;RE HERE TO HELP</span>
              <h1 className={styles.bannerTitle}>Contact Skill Store</h1>
              <div className={styles.yellowBar}></div>
              <p className={styles.bannerSubtitle}>
                Thank you for choosing Skill Store! Reach out for product guidance, bulk pricing, spare parts, or order support.
              </p>
            </div>
          </div>
        </section>

        {/* 3-Column Info Cards Grid */}
        <section className={styles.cardsSection}>
          <div className="container">
            <div className={styles.contactGrid}>
              {/* Card 1: Call Us */}
              <div className={styles.infoCard}>
                <div className={styles.iconWrapper}>
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
                  </svg>
                </div>
                <h2>Customer Support</h2>
                <p className={styles.cardDesc}>
                  Have questions about pressure washers, compatibility, spare parts, or an active order? Our support team is ready to assist.
                </p>
                <div className={styles.cardValue}>
                  <a href="tel:+919500694111">+91 95006 94111</a>
                </div>
                <span className={styles.cardNote}>Mon - Sat: 10:00 AM - 7:00 PM</span>

                <div className={styles.actionRow}>
                  <a href="tel:+919500694111" className={styles.actionBtn}>
                    Call Now &rarr;
                  </a>
                  <a
                    href="https://wa.me/919500694111"
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.whatsappBtn}
                  >
                    WhatsApp Support
                  </a>
                </div>
              </div>

              {/* Card 2: Email Us */}
              <div className={styles.infoCard}>
                <div className={styles.iconWrapper}>
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
                    <polyline points="22,6 12,13 2,6"></polyline>
                  </svg>
                </div>
                <h2>Email Inbox</h2>
                <p className={styles.cardDesc}>
                  Send us an email for bulk dealer enquiries, quotations, order invoices, or technical assistance.
                </p>
                <div className={styles.cardValue}>
                  <a href="mailto:support.skillstore@gmail.com">support.skillstore@gmail.com</a>
                </div>
                <span className={styles.cardNote}>We reply within 24 hours</span>

                <div className={styles.actionRow}>
                  <a href="mailto:support.skillstore@gmail.com" className={styles.actionBtn}>
                    Send Email &rarr;
                  </a>
                </div>
              </div>

              {/* Card 3: Store & Mailing Address */}
              <div className={styles.infoCard}>
                <div className={styles.iconWrapper}>
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                    <circle cx="12" cy="10" r="3"></circle>
                  </svg>
                </div>
                <h2>Store &amp; Mailing Address</h2>
                <p className={styles.cardDesc}>
                  Visit our physical store and dispatch hub located at Sidco Industrial Estate, Coimbatore.
                </p>
                <div className={styles.addressBox}>
                  <strong>Skill Store</strong>
                  <span>E-45/B, Sidco Industrial Estate,</span>
                  <span>Kurichi, Coimbatore - 641021</span>
                </div>
                <span className={styles.cardNote}>Monday - Saturday &bull; Sunday: Closed</span>
              </div>
            </div>
          </div>
        </section>
      </main>

      <NewFooter />
    </div>
  );
}
