"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import styles from "./NewBrandSection.module.css";

interface BrandItem {
  id: string;
  name: string;
  logo: string;
  isAvailableInDb: boolean;
}

const TARGET_BRANDS: BrandItem[] = [
  { id: "tuqo", name: "TUQO", logo: "/images/brands/tuqo.png", isAvailableInDb: false },
  { id: "mitsuki", name: "Mitsuki", logo: "/images/brands/mitsuki.png", isAvailableInDb: false },
  { id: "metso", name: "Metso", logo: "/images/brands/metso.png", isAvailableInDb: false },
];

export default function NewBrandSection() {
  const [brands, setBrands] = useState<BrandItem[]>(TARGET_BRANDS);

  useEffect(() => {
    let isMounted = true;
    fetch(`/api/brands?_t=${Date.now()}`, { cache: "no-store" })
      .then((res) => res.json())
      .then((json) => {
        if (!isMounted) return;
        if (json.success && Array.isArray(json.data) && json.data.length > 0) {
          const dbBrands: BrandItem[] = json.data.map(
            (b: { id: string; name: string; logo?: string }) => ({
              id: b.id,
              name: b.name,
              logo: b.logo || `/images/brands/${b.id.toLowerCase()}.png`,
              isAvailableInDb: true,
            })
          );

          const byId = new Map(dbBrands.map((b) => [b.id.toLowerCase(), b]));
          const targetSet = new Set(TARGET_BRANDS.map((t) => t.id.toLowerCase()));

          // Keep core brands in order (using DB version if created), then append all other backend-created brands
          const orderedCore = TARGET_BRANDS.map((tb) => byId.get(tb.id.toLowerCase()) || tb);
          const extraDbBrands = dbBrands.filter((b) => !targetSet.has(b.id.toLowerCase()));

          setBrands([...orderedCore, ...extraDbBrands]);
        }
      })
      .catch(() => {});

    return () => {
      isMounted = false;
    };
  }, []);

  // Duplicate list enough times for seamless infinite marquee regardless of brand count
  const marqueeItems = brands.length <= 4 ? [...brands, ...brands, ...brands, ...brands] : [...brands, ...brands];

  return (
    <section className={styles.brandSection}>
      <div className="container">
        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionTitle}>Shop by Brand</h2>
          <div className={styles.yellowBar}></div>
          <p className={styles.sectionSubtitle}>
            Trusted brands for professional cleaning and maintenance.
          </p>
        </div>

        <div className={styles.marqueeViewport}>
          <div className={styles.marqueeTrack}>
            {marqueeItems.map((brand, idx) =>
              brand.isAvailableInDb ? (
                <Link
                  key={`${brand.id}-${idx}`}
                  href={`/shop/${brand.id.toLowerCase()}`}
                  className={styles.brandCard}
                  aria-label={`Shop ${brand.name} products`}
                >
                  <div className={styles.logoWrap}>
                    {brand.logo ? (
                      <Image
                        src={brand.logo}
                        alt={brand.name}
                        width={180}
                        height={62}
                        className={styles.brandLogo}
                      />
                    ) : (
                      <span className={styles.brandFallbackName}>{brand.name}</span>
                    )}
                  </div>
                </Link>
              ) : (
                <a
                  key={`${brand.id}-${idx}`}
                  href="#"
                  onClick={(e) => e.preventDefault()}
                  className={`${styles.brandCard} ${styles.brandCardPending}`}
                  aria-label={`${brand.name} (Coming Soon)`}
                  title={`${brand.name} - Coming Soon`}
                >
                  <div className={styles.logoWrap}>
                    {brand.logo ? (
                      <Image
                        src={brand.logo}
                        alt={brand.name}
                        width={180}
                        height={62}
                        className={styles.brandLogo}
                      />
                    ) : (
                      <span className={styles.brandFallbackName}>{brand.name}</span>
                    )}
                  </div>
                </a>
              )
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
