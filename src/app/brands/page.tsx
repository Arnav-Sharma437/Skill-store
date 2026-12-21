"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import NewHomeHeader from "@/components/home-new/NewHomeHeader";
import NewFooter from "@/components/home-new/NewFooter";
import styles from "./BrandsPage.module.css";

interface BrandItem {
  id: string;
  name: string;
  logo: string;
  tagline?: string;
  sliderBgColor?: string;
}

export default function AllBrandsPage() {
  const [brands, setBrands] = useState<BrandItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    fetch(`/api/brands?_t=${Date.now()}`, { cache: "no-store" })
      .then((res) => res.json())
      .then((json) => {
        if (!isMounted) return;
        if (json.success && Array.isArray(json.data)) {
          setBrands(
            json.data.map((b: {
              id: string;
              name: string;
              logo?: string;
              tagline?: string;
              sliderBgColor?: string;
            }) => ({
              id: b.id,
              name: b.name,
              logo: (b.logo || "").trim() || `/images/brands/${b.id.toLowerCase()}.png`,
              tagline: b.tagline || "",
              sliderBgColor: (b.sliderBgColor || "").trim() || "#ffffff",
            }))
          );
        }
        setLoading(false);
      })
      .catch(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <>
      <NewHomeHeader />
      <main className={styles.main}>
        <div className={styles.breadcrumbBar}>
          <div className="container">
            <div className={styles.breadcrumbContent}>
              <Link href="/">HOME</Link>
              <span className={styles.separator}>/</span>
              <span className={styles.current}>BRANDS</span>
            </div>
          </div>
        </div>

        <div className="container">
          <div className={styles.headerBlock}>
            <h1 className={styles.title}>Shop by Brands</h1>
            <div className={styles.titleUnderline}></div>
          </div>

          {loading ? (
            <div className={styles.loadingState}>
              <div className={styles.spinner}></div>
              <p>Loading brands...</p>
            </div>
          ) : brands.length > 0 ? (
            <div className={styles.brandsGrid}>
              {brands.map((brand) => (
                <Link
                  key={brand.id}
                  href={`/shop/${brand.id.toLowerCase()}`}
                  className={styles.brandCard}
                >
                  <div
                    className={styles.logoBox}
                    style={{ backgroundColor: brand.sliderBgColor || "#ffffff" }}
                  >
                    {brand.logo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={brand.logo} alt={brand.name} className={styles.brandLogo} />
                    ) : (
                      <span className={styles.brandFallback}>{brand.name}</span>
                    )}
                  </div>
                  <div className={styles.cardBody}>
                    <h2 className={styles.brandName}>{brand.name}</h2>
                    {brand.tagline && <p className={styles.brandTagline}>{brand.tagline}</p>}
                    <span className={styles.exploreCta}>
                      Explore Brand <span aria-hidden="true">&rarr;</span>
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className={styles.emptyState}>
              <p>No brands available yet.</p>
            </div>
          )}
        </div>
      </main>
      <NewFooter />
    </>
  );
}
