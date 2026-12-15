"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import NewHomeHeader from "@/components/home-new/NewHomeHeader";
import NewFooter from "@/components/home-new/NewFooter";
import { optimizeProductCard } from "@/lib/imageOptimization";
import homeStyles from "../home-new/HomeNew.module.css";
import styles from "./CategoriesPage.module.css";

interface DisplaySubCategory {
  name: string;
  slug: string;
}

interface DisplayCategory {
  slug: string;
  name: string;
  description: string;
  imageUrl: string;
  productCount: number;
  subCategories?: DisplaySubCategory[];
}

export default function CategoriesPage() {
  const [categoriesList, setCategoriesList] = useState<DisplayCategory[]>([]);
  const [loading, setLoading] = useState(true);

  function getCategoryImage(slug: string, fallbackImg?: string) {
    if (fallbackImg && fallbackImg.startsWith("http")) return fallbackImg;
    switch (slug) {
      case "high-pressure-washer":
      case "domestic-pressure-washer":
        return "/images/products/cdw400.jpg";
      case "professional-pressure-washer":
      case "air-compressor":
      case "oil-free-compressor":
      case "oil-type-compressor":
        return "/images/products/compressor.jpg";
      case "vaccum-cleaner":
        return "/images/products/cdw400.jpg";
      case "autocare-detailing":
      case "accessories-spares":
        return "/images/products/trigger_gun.jpg";
      case "cordless-tools":
      case "power-tools":
        return "/images/products/hw2000.jpg";
      case "hand-tools":
        return "/images/products/nozzle_tips.jpg";
      default:
        return fallbackImg || "/images/products/hw2000.jpg";
    }
  }

  useEffect(() => {
    fetch("/api/categories?_t=" + Date.now(), { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.categories)) {
          const mapped: DisplayCategory[] = data.categories.map((c: {
            id?: string;
            slug?: string;
            name?: string;
            description?: string;
            imageUrl?: string;
            image?: string;
            productCount?: number;
            subcategories?: Array<{ id: string; name: string }>;
            subCategories?: Array<{ slug: string; name: string }>;
          }) => {
            const rawSubcats = c.subcategories || c.subCategories || [];
            const subCategories: DisplaySubCategory[] = rawSubcats.map((s) => ({
              slug: (s as { id?: string; slug?: string }).id || (s as { slug?: string }).slug || "",
              name: s.name || ""
            }));

            const slug = c.slug || c.id || "";
            return {
              slug,
              name: c.name || slug,
              description: c.description || `Explore our high-quality range of ${c.name || slug}.`,
              imageUrl: getCategoryImage(slug, c.imageUrl || c.image),
              productCount: c.productCount !== undefined ? c.productCount : 0,
              subCategories
            };
          });

          setCategoriesList(mapped);
        } else {
          setCategoriesList([]);
        }
      })
      .catch((err) => {
        console.error("Error loading categories:", err);
        setCategoriesList([]);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  return (
    <div className={homeStyles.homeNewScope}>
      <NewHomeHeader />

      <main className={styles.main}>
        {/* Breadcrumb Bar */}
        <div className={styles.breadcrumbBar}>
          <div className="container">
            <div className={styles.breadcrumbContent}>
              <Link href="/">HOME</Link>
              <span className={styles.separator}>/</span>
              <span className={styles.activeCrumb}>SHOP BY CATEGORIES</span>
            </div>
          </div>
        </div>

        <div className="container">
          {/* Header Block */}
          <div className={styles.headerBlock}>
            <span className={styles.subtitle}>COMPLETE PRODUCT DIRECTORY</span>
            <h1 className={styles.title}>Shop by Categories</h1>
            <div className={styles.titleUnderline}></div>
            <p className={styles.leadText}>
              Browse our wide range of professional cleaning, detailing, and maintenance equipment.
            </p>
          </div>

          {loading ? (
            <div className={styles.loadingState}>
              <div className={styles.spinner}></div>
              <p className={styles.loadingText}>Loading categories...</p>
            </div>
          ) : categoriesList.length > 0 ? (
            <div className={styles.categoriesGrid}>
              {categoriesList.map((cat) => (
                <Link href={`/category/${cat.slug}`} key={cat.slug} className={styles.categoryCard}>
                  <div className={styles.imageWrapper}>
                    <Image
                      src={optimizeProductCard(cat.imageUrl)}
                      alt={cat.name}
                      width={400}
                      height={400}
                      loading="lazy"
                      className={styles.categoryImg}
                    />
                    <span className={styles.countPill}>{cat.productCount} Products</span>
                  </div>

                  <div className={styles.cardBody}>
                    <h2 className={styles.categoryName}>{cat.name}</h2>
                    <p className={styles.categoryDesc}>{cat.description}</p>

                    {cat.subCategories && cat.subCategories.length > 0 && (
                      <div className={styles.subCatLinks}>
                        {cat.subCategories.slice(0, 4).map((sub) => (
                          <span key={sub.slug || sub.name} className={styles.subCatTag}>
                            {sub.name}
                          </span>
                        ))}
                        {cat.subCategories.length > 4 && (
                          <span className={styles.subCatMore}>+{cat.subCategories.length - 4} more</span>
                        )}
                      </div>
                    )}

                    <div className={styles.exploreBtn}>
                      <span>Explore Range</span>
                      <span aria-hidden="true">&rarr;</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className={styles.emptyState}>
              <p className={styles.emptyText}>No categories available yet.</p>
              <Link href="/" className={styles.homeBtn}>
                Return to Home
              </Link>
            </div>
          )}
        </div>
      </main>

      <NewFooter />
    </div>
  );
}
