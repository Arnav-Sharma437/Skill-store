import React from "react";
import Link from "next/link";
import Image from "next/image";
import styles from "./Footer.module.css";

export default function Footer() {
  return (
    <footer className={styles.footer}>
      {/* Sleek Top Social Connect & Brand Bar */}
      <div className={styles.topBar}>
        <div className={`${styles.topBarContainer} container`}>
          <div className={styles.topBarText}>
            <span className={styles.topBarBadge}>OFFICIAL SOCIAL CHANNELS</span>
            <p className={styles.topBarHeading}>Connect with Skill Store for machinery demos, spare parts &amp; updates</p>
          </div>

          {/* Social Icons Row */}
          <div className={styles.socialsRow}>
            <a 
              href="https://www.facebook.com/share/19iTiP4m9P/?mibextid=wwXIfr" 
              target="_blank" 
              rel="noopener noreferrer" 
              className={`${styles.socialCircle} ${styles.socialFacebook}`} 
              aria-label="Facebook"
            >
              <Image 
                src="/images/logos/fb-icon.png" 
                alt="Facebook" 
                width={26} 
                height={26} 
                loading="lazy"
                style={{ objectFit: 'contain' }}
              />
            </a>
            <a 
              href="https://www.instagram.com/skill_store_retail?stkn=MWk2aWxodTYwdDUxaw==" 
              target="_blank" 
              rel="noopener noreferrer" 
              className={`${styles.socialCircle} ${styles.socialInstagram}`} 
              aria-label="Instagram"
            >
              <Image 
                src="/images/logos/insta-icon.png" 
                alt="Instagram" 
                width={26} 
                height={26} 
                loading="lazy"
                style={{ objectFit: 'contain' }}
              />
            </a>
            <a 
              href="https://wa.me/919500694111" 
              target="_blank" 
              rel="noopener noreferrer" 
              className={`${styles.socialCircle} ${styles.socialWhatsapp}`} 
              aria-label="WhatsApp Support"
            >
              <Image 
                src="/images/logos/wa-icon.png" 
                alt="WhatsApp" 
                width={26} 
                height={26} 
                loading="lazy"
                style={{ objectFit: 'contain' }}
              />
            </a>
          </div>
        </div>
      </div>

      {/* Footer Content Grid */}
      <div className={styles.mainFooter}>
        <div className={`${styles.container} container`}>
          {/* Column 1: Info & Brand */}
          <div className={styles.columnBrand}>
            <div className={styles.logo}>
              <Image 
                src="/images/logos/footer-logo.png" 
                alt="Skill Store Logo" 
                width={150} 
                height={42} 
                loading="lazy"
                style={{ objectFit: 'contain' }}
              />
            </div>
            <p className={styles.slogan}>Elevate Your Expertise With Quality Tools &amp; Power</p>

            <div className={styles.contactList}>
              <div className={styles.contactItem}>
                <span className={styles.contactIcon}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#132c66" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
                    <polyline points="9 22 9 12 15 12 15 22"></polyline>
                  </svg>
                </span>
                <span className={styles.contactText}>E-45/B, Sidco Industrial Estate, Kurichi, Coimbatore - 641021</span>
              </div>
              <div className={styles.contactItem}>
                <span className={styles.contactIcon}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#132c66" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
                  </svg>
                </span>
                <span className={styles.contactText}>Phone: +91 95006 94111 (Time : 10:00 AM - 7:00 PM)</span>
              </div>
              <div className={styles.contactItem}>
                <span className={styles.contactIcon}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#132c66" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
                    <polyline points="22,6 12,13 2,6"></polyline>
                  </svg>
                </span>
                <span className={styles.contactText}>Email: support.skillstore@gmail.com</span>
              </div>
            </div>
          </div>

          {/* Column 2: Service & Support */}
          <div className={styles.columnLinks}>
            <h4 className={styles.columnTitle}>SERVICE &amp; SUPPORT</h4>
            <nav className={styles.nav}>
              <Link href="/about" className={styles.link}>ABOUT US</Link>
              <Link href="/contact" className={styles.link}>CONTACT US</Link>
              <Link href="/privacy" className={styles.link}>PRIVACY POLICY</Link>
              <Link href="/terms" className={styles.link}>TERMS &amp; CONDITIONS</Link>
              <Link href="/refunds" className={styles.link}>CANCELLATION &amp; REFUND POLICY</Link>
            </nav>
          </div>

          {/* Column 3: Quick Links */}
          <div className={styles.columnLinks}>
            <h4 className={styles.columnTitle}>QUICK LINKS</h4>
            <nav className={styles.nav}>
              <Link href="/category/high-pressure-washer" className={styles.link}>PRESSURE WASHERS</Link>
              <Link href="/category/power-tools" className={styles.link}>POWER TOOLS</Link>
              <Link href="/category/hand-tools" className={styles.link}>HAND TOOLS</Link>
              <Link href="/category/accessories-spares" className={styles.link}>ACCESSORIES &amp; SPARES</Link>
            </nav>
          </div>

          {/* Column 4: Information */}
          <div className={styles.columnLinks}>
            <h4 className={styles.columnTitle}>INFORMATION</h4>
            <nav className={styles.nav}>
              <Link href="/account" className={styles.link}>MY ACCOUNT</Link>
              <Link href="/coming-soon?page=Order%20History" className={styles.link}>ORDER HISTORY</Link>
              <Link href="/wishlist" className={styles.link}>MY WISHLIST</Link>
              <Link href="/coming-soon?page=Order%20Tracking" className={styles.link}>TRACKING YOUR ORDER</Link>
            </nav>
          </div>
        </div>
      </div>

      {/* Black Copyright Bar */}
      <div className={styles.copyrightBar}>
        <div className={`${styles.copyrightContainer} container`}>
          <p className={styles.copyrightText}>COPYRIGHT © 2026 SKILLSTORE ALL RIGHT RESERVED</p>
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
