import React from "react";
import Link from "next/link";
import Image from "next/image";
import styles from "./NewMeetBanner.module.css";

export default function NewMeetBanner() {
  return (
    <section className={styles.meetSection}>
      <div className="container">
        <div className={styles.bannerCard}>
          <div className={styles.leftAccent}></div>
          <div className={styles.rightAccent}></div>

          <div className={styles.bannerInner}>
            <div className={styles.logoWrap}>
              <Image
                src="/images/logos/footer-logo.png"
                alt="Skill Store"
                width={150}
                height={42}
                className={styles.logoImg}
              />
            </div>

            <h2 className={styles.heading}>MEET SKILL STORE</h2>
            <p className={styles.description}>
              Your trusted destination for high-performance cleaning and maintenance equipment for home, industrial and commercial use.
            </p>

            <Link href="/about" className={styles.learnMoreBtn}>
              <span>Learn More</span>
              <span aria-hidden="true">&rarr;</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
