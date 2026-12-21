"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { optimizeProductCard } from "@/lib/imageOptimization";
import styles from "./NewTopDealsSection.module.css";

interface DealProduct {
  id: string;
  title: string;
  price: number;
  originalPrice: number;
  imageUrl: string;
  inStock?: boolean;
  stockQuantity?: number;
  isBestSeller?: boolean;
  isTopDeal?: boolean;
}

export default function NewTopDealsSection() {
  const [products, setProducts] = useState<DealProduct[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let isMounted = true;
    async function loadTopDeals() {
      try {
        // Fetch Top Deal tagged products first; fallback to general discounted products
        const topRes = await fetch(`/api/products?topDeals=true&limit=4&_t=${Date.now()}`, { cache: "no-store" });
        let items: DealProduct[] = [];
        if (topRes.ok) {
          const topJson = await topRes.json();
          if (topJson.success && Array.isArray(topJson.data) && topJson.data.length > 0) {
            items = topJson.data.map((item: {
              id: string;
              title: string;
              price: number;
              originalPrice?: number;
              imageUrl: string;
              inStock?: boolean;
              stockQuantity?: number;
              isBestSeller?: boolean;
              isTopDeal?: boolean;
            }) => ({
              id: item.id,
              title: item.title,
              price: Number(item.price) || 0,
              originalPrice: Number(item.originalPrice) || Number(item.price) || 0,
              imageUrl: item.imageUrl || "/images/products/cdw400.jpg",
              inStock: item.inStock !== false,
              stockQuantity: item.stockQuantity,
              isBestSeller: Boolean(item.isBestSeller),
              isTopDeal: Boolean(item.isTopDeal),
            }));
          }
        }

        if (items.length === 0) {
          const res = await fetch(`/api/products?limit=12&_t=${Date.now()}`, { cache: "no-store" });
          if (res.ok) {
            const json = await res.json();
            if (json.success && Array.isArray(json.data)) {
              const allMapped: DealProduct[] = json.data.map((item: {
                id: string;
                title: string;
                price: number;
                originalPrice?: number;
                imageUrl: string;
                inStock?: boolean;
                stockQuantity?: number;
                isBestSeller?: boolean;
                isTopDeal?: boolean;
              }) => ({
                id: item.id,
                title: item.title,
                price: Number(item.price) || 0,
                originalPrice: Number(item.originalPrice) || Number(item.price) || 0,
                imageUrl: item.imageUrl || "/images/products/cdw400.jpg",
                inStock: item.inStock !== false,
                stockQuantity: item.stockQuantity,
                isBestSeller: Boolean(item.isBestSeller),
                isTopDeal: Boolean(item.isTopDeal),
              }));

              items = [...allMapped]
                .sort((a, b) => {
                  const discA = a.originalPrice > a.price ? (a.originalPrice - a.price) / a.originalPrice : 0;
                  const discB = b.originalPrice > b.price ? (b.originalPrice - b.price) / b.originalPrice : 0;
                  return discB - discA;
                })
                .slice(0, 4);
            }
          }
        }

        if (isMounted) {
          setProducts(items.slice(0, 4));
        }
      } catch {
        // Ignore
      } finally {
        if (isMounted) setLoaded(true);
      }
    }
    loadTopDeals();
    return () => {
      isMounted = false;
    };
  }, []);

  if (loaded && products.length === 0) return null;

  return (
    <section className={styles.dealsSection}>
      <div className="container">
        <div className={styles.headerRow}>
          <div>
            <h2 className={styles.sectionTitle}>Top Deals</h2>
            <div className={styles.yellowBar}></div>
          </div>

          <Link href="/top-deals" className={styles.viewAllBtn}>
            <span>View All Deals</span>
            <span aria-hidden="true">&rarr;</span>
          </Link>
        </div>

        <div className={styles.dealsGrid}>
          {products.map((product) => {
            const isOutOfStock =
              product.inStock === false ||
              (typeof product.stockQuantity === "number" && product.stockQuantity <= 0);
            const discountPct =
              product.originalPrice > product.price
                ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
                : 0;

            return (
              <div key={product.id} className={styles.dealCard}>
                {discountPct > 0 && (
                  <span className={styles.discountBadge}>-{discountPct}%</span>
                )}
                {isOutOfStock && (
                  <span className={styles.outOfStockBadge}>Out of Stock</span>
                )}

                <Link href={`/product/${product.id}`} className={styles.imageWrap}>
                  <Image
                    src={optimizeProductCard(product.imageUrl)}
                    alt={product.title}
                    width={240}
                    height={200}
                    className={styles.productImg}
                  />
                </Link>

                <div className={styles.cardBody}>
                  <Link href={`/product/${product.id}`} className={styles.titleLink}>
                    <h3 className={styles.productTitle} title={product.title}>
                      {product.title}
                    </h3>
                  </Link>

                  <div className={styles.priceRow}>
                    <span className={styles.price}>
                      ₹{product.price.toLocaleString("en-IN")}
                    </span>
                    {product.originalPrice > product.price && (
                      <span className={styles.originalPrice}>
                        ₹{product.originalPrice.toLocaleString("en-IN")}
                      </span>
                    )}
                  </div>

                  {isOutOfStock ? (
                    <button type="button" disabled className={styles.disabledBtn}>
                      Out of Stock
                    </button>
                  ) : (
                    <Link href={`/product/${product.id}`} className={styles.shopNowBtn}>
                      <span>Shop Now</span>
                      <span aria-hidden="true">&rarr;</span>
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
