import React from "react";
import styles from "./NewContactStrip.module.css";

export default function NewContactStrip() {
  return (
    <section className={styles.contactStripSection}>
      <div className="container">
        <div className={styles.contactGrid}>
          {/* Timings */}
          <div className={styles.contactItem}>
            <div className={styles.iconCircle}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
            </div>
            <div>
              <h3 className={styles.itemTitle}>TIMINGS</h3>
              <p className={styles.itemLine}>Mon - Sat: 10:00 AM - 7:00 PM</p>
              <p className={styles.itemLine}>Sunday: Closed</p>
            </div>
          </div>

          {/* Contact Us */}
          <div className={styles.contactItem}>
            <div className={styles.iconCircle}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
              </svg>
            </div>
            <div>
              <h3 className={styles.itemTitle}>CONTACT US</h3>
              <p className={styles.itemLine}>
                <a href="tel:+919500694111" className={styles.itemLink}>+91 95006 94111</a>
              </p>
              <p className={styles.itemLine}>
                <a href="mailto:support.skillstore@gmail.com" className={styles.itemLink}>support.skillstore@gmail.com</a>
              </p>
            </div>
          </div>

          {/* Store Location */}
          <div className={styles.contactItem}>
            <div className={styles.iconCircle}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
            </div>
            <div>
              <h3 className={styles.itemTitle}>STORE LOCATION</h3>
              <p className={styles.itemLine}>E-45/B, Sidco Industrial Estate,</p>
              <p className={styles.itemLine}>Kurichi, Coimbatore - 641021</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
