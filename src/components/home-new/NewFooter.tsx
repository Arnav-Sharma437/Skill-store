"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import styles from "./NewFooter.module.css";

export default function NewFooter() {
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail("");
    setTimeout(() => setSubscribed(false), 3500);
  };

  return (
    <footer className={styles.footer}>
      <div className={styles.mainFooter}>
        <div className={`${styles.footerGrid} container`}>
          {/* Column 1: Brand & Social */}
          <div className={styles.brandCol}>
            <Link href="/home-new" className={styles.logoLink}>
              <Image
                src="/images/logos/footer-logo.png"
                alt="Skill Store Logo"
                width={150}
                height={42}
                loading="lazy"
                className={styles.logoImg}
              />
            </Link>
            <p className={styles.slogan}>
              Elevate Your Expertise With Quality Tools &amp; Power
            </p>
            <div className={styles.socialsRow}>
              <a
                href="https://www.facebook.com/share/19iTiP4m9P/?mibextid=wwXIfr"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
                className={styles.socialBtn}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
                </svg>
              </a>
              <a
                href="https://www.instagram.com/skill_store_retail?stkn=MWk2aWxodTYwdDUxaw=="
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className={styles.socialBtn}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                </svg>
              </a>
              <a
                href="https://wa.me/919500694111"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp"
                className={styles.socialBtn}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                </svg>
              </a>
            </div>
          </div>

          {/* Column 2: Company */}
          <div className={styles.linkCol}>
            <h4 className={styles.colTitle}>COMPANY</h4>
            <nav className={styles.navList}>
              <Link href="/about" className={styles.navLink}>About Us</Link>
              <Link href="/contact" className={styles.navLink}>Contact Us</Link>
              <Link href="/privacy" className={styles.navLink}>Privacy Policy</Link>
              <Link href="/terms" className={styles.navLink}>Terms &amp; Conditions</Link>
              <Link href="/refunds" className={styles.navLink}>Cancellation &amp; Refund</Link>
            </nav>
          </div>

          {/* Column 3: My Account */}
          <div className={styles.linkCol}>
            <h4 className={styles.colTitle}>MY ACCOUNT</h4>
            <nav className={styles.navList}>
              <Link href="/account" className={styles.navLink}>My Account</Link>
              <Link href="/account" className={styles.navLink}>Order History</Link>
              <Link href="/wishlist" className={styles.navLink}>Wishlist</Link>
              <Link href="/track-order" className={styles.navLink}>Track Your Order</Link>
              <Link href="/cart" className={styles.navLink}>Shopping Cart</Link>
            </nav>
          </div>

          {/* Column 4: Quick Links */}
          <div className={styles.linkCol}>
            <h4 className={styles.colTitle}>QUICK LINKS</h4>
            <nav className={styles.navList}>
              <Link href="/categories" className={styles.navLink}>Shop by Category</Link>
              <Link href="/category/high-pressure-washer" className={styles.navLink}>Pressure Washers</Link>
              <Link href="/category/power-tools" className={styles.navLink}>Power Tools</Link>
              <Link href="/category/hand-tools" className={styles.navLink}>Hand Tools</Link>
              <Link href="/category/accessories-spares" className={styles.navLink}>Accessories &amp; Spares</Link>
            </nav>
          </div>

          {/* Column 5: Stay Updated */}
          <div className={styles.newsletterCol}>
            <h4 className={styles.colTitle}>STAY UPDATED</h4>
            <p className={styles.newsletterDesc}>
              Get the latest offers, new products and exclusive deals.
            </p>
            <form onSubmit={handleSubscribe} className={styles.newsletterForm}>
              <input
                type="email"
                placeholder="Enter your email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className={styles.newsletterInput}
                aria-label="Email address"
              />
              <button type="submit" className={styles.newsletterBtn} aria-label="Subscribe">
                &rarr;
              </button>
            </form>
            {subscribed && (
              <p className={styles.subscribedMsg}>Thanks for subscribing!</p>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Copyright Bar */}
      <div className={styles.bottomBar}>
        <div className={`${styles.bottomInner} container`}>
          <p className={styles.copyrightText}>&copy; 2026 Skill Store. All Rights Reserved.</p>
          <p className={styles.developerText}>
            Developed by{" "}
            <a
              href="https://www.arnavtrinity.si/"
              target="_blank"
              rel="noopener noreferrer"
              className={styles.developerLink}
            >
              Arnav Trinity
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
