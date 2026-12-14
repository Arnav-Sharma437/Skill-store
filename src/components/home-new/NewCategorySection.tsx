"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { optimizeGalleryThumbnail } from "@/lib/imageOptimization";
import styles from "./NewCategorySection.module.css";

interface CategoryCardItem {
  id: string;
  name: string;
  imageUrl: string;
}

export default function NewCategorySection() {
  const [categories, setCategories] = useState<CategoryCardItem[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let isMounted = true;
    fetch(`/api/categories?_t=${Date.now()}`, { cache: "no-store" })
      .then((res) => res.json())
      .then((json) => {
        if (!isMounted) return;
        if (json.success && Array.isArray(json.categories)) {
          const mapped: CategoryCardItem[] = json.categories.slice(0, 7).map((c: {
            id?: string;
            slug?: string;
            name?: string;
            imageUrl?: string;
            image?: string;
          }) => ({
            id: c.slug || c.id || "",
            name: c.name || "",
            imageUrl: c.imageUrl || c.image || "/images/products/cdw400.jpg",
          }));
          setCategories(mapped);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (isMounted) setLoaded(true);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  if (loaded && categories.length === 0) return null;

  return (
    <section className={styles.categorySection}>
      <div className="container">
        <div className={styles.headerRow}>
          <div>
            <h2 className={styles.sectionTitle}>Shop by Category</h2>
            <div className={styles.yellowBar}></div>
            <p className={styles.sectionSubtitle}>
              Browse our wide range of cleaning and maintenance solutions.
            </p>
          </div>

          <Link href="/categories" className={styles.viewAllBtn}>
            <span>View All Categories</span>
            <span aria-hidden="true">&rarr;</span>
          </Link>
        </div>

        <div className={styles.categoriesGrid}>
          {categories.map((cat) => (
            <Link key={cat.id} href={`/category/${cat.id}`} className={styles.categoryCard}>
              <div className={styles.imageBox}>
                <Image
                  src={optimizeGalleryThumbnail(cat.imageUrl)}
                  alt={cat.name}
                  width={120}
                  height={120}
                  className={styles.categoryImg}
                />
              </div>
              <h3 className={styles.categoryName}>{cat.name}</h3>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
