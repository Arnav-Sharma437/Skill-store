"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import styles from "./NewBrandSection.module.css";

interface BrandItem {
  id: string;
  name: string;
  logo: string;
  sliderBgColor?: string;
  isAvailableInDb: boolean;
}

const TARGET_BRANDS: BrandItem[] = [
  { id: "tuqo", name: "TUQO", logo: "/images/brands/tuqo.png", isAvailableInDb: false },
  { id: "mitsuki", name: "Mitsuki", logo: "/images/brands/mitsuki.png", isAvailableInDb: false },
  { id: "metso", name: "Metso", logo: "/images/brands/metso.png", isAvailableInDb: false },
];

function BrandLogoImage({ brand }: { brand: BrandItem }) {
  const localFallback = `/images/brands/${brand.id.toLowerCase()}.png`;
  const [src, setSrc] = useState<string>(brand.logo || localFallback);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setSrc(brand.logo || localFallback);
    setFailed(false);
  }, [brand.logo, localFallback]);

  if (failed || !src) {
    return <span className={styles.brandFallbackName}>{brand.name}</span>;
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={brand.name}
      className={styles.brandLogo}
      loading="lazy"
      onError={() => {
        if (src !== localFallback) {
          setSrc(localFallback);
        } else {
          setFailed(true);
        }
      }}
    />
  );
}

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
            (b: { id: string; name: string; logo?: string; sliderBgColor?: string }) => ({
              id: b.id,
              name: b.name,
              logo: (b.logo || "").trim() || `/images/brands/${b.id.toLowerCase()}.png`,
              sliderBgColor: (b.sliderBgColor || "").trim() || "#ffffff",
              isAvailableInDb: true,
            })
          );

          const byId = new Map(dbBrands.map((b) => [b.id.toLowerCase(), b]));
          const targetSet = new Set(TARGET_BRANDS.map((t) => t.id.toLowerCase()));

          const orderedCore = TARGET_BRANDS.map((tb) => {
            const dbMatch = byId.get(tb.id.toLowerCase());
            if (!dbMatch) return tb;
            return {
              ...dbMatch,
              logo: dbMatch.logo || tb.logo,
            };
          });
          const extraDbBrands = dbBrands.filter((b) => !targetSet.has(b.id.toLowerCase()));

          setBrands([...orderedCore, ...extraDbBrands]);
        }
      })
      .catch(() => {});

    return () => {
      isMounted = false;
    };
  }, []);

  const marqueeItems = brands.length <= 4 ? [...brands, ...brands, ...brands, ...brands] : [...brands, ...brands];

  return (
    <section className={styles.brandSection}>
      <div className="container">
        <div className={styles.headerRow}>
          <div>
            <h2 className={styles.sectionTitle}>Shop by Brand</h2>
            <div className={styles.yellowBar}></div>
          </div>

          <Link href="/brands" className={styles.viewAllBtn}>
            <span>View All</span>
            <span aria-hidden="true">&rarr;</span>
          </Link>
        </div>

        <div className={styles.marqueeViewport}>
          <div className={styles.marqueeTrack}>
            {marqueeItems.map((brand, idx) =>
              brand.isAvailableInDb ? (
                <Link
                  key={`${brand.id}-${idx}`}
                  href={`/shop/${brand.id.toLowerCase()}`}
                  className={styles.brandCard}
                  style={brand.sliderBgColor ? { backgroundColor: brand.sliderBgColor } : undefined}
                  aria-label={`Shop ${brand.name} products`}
                >
                  <div className={styles.logoWrap}>
                    <BrandLogoImage brand={brand} />
                  </div>
                </Link>
              ) : (
                <a
                  key={`${brand.id}-${idx}`}
                  href="#"
                  onClick={(e) => e.preventDefault()}
                  className={`${styles.brandCard} ${styles.brandCardPending}`}
                  style={brand.sliderBgColor ? { backgroundColor: brand.sliderBgColor } : undefined}
                  aria-label={`${brand.name} (Coming Soon)`}
                  title={`${brand.name} - Coming Soon`}
                >
                  <div className={styles.logoWrap}>
                    <BrandLogoImage brand={brand} />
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
