"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import NewHomeHeader from "@/components/home-new/NewHomeHeader";
import NewFooter from "@/components/home-new/NewFooter";
import { useApp } from "@/context/AppContext";
import { CategoryProduct } from "@/data/categories";
import { optimizeProductCard } from "@/lib/imageOptimization";
import styles from "@/app/category/[slug]/CategoryPage.module.css";

interface CollectionProductsPageProps {
  title: string;
  breadcrumbLabel: string;
  apiUrl: string;
  emptyMessage: string;
}

export default function CollectionProductsPage({
  title,
  breadcrumbLabel,
  apiUrl,
  emptyMessage,
}: CollectionProductsPageProps) {
  const router = useRouter();
  const { addToCart, toggleWishlist, isInWishlist } = useApp();

  const [filterPrice, setFilterPrice] = useState("all");
  const [sortBy, setSortBy] = useState("default");
  const [products, setProducts] = useState<CategoryProduct[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    async function load() {
      try {
        const res = await fetch(`${apiUrl}${apiUrl.includes("?") ? "&" : "?"}_t=${Date.now()}`, {
          cache: "no-store",
        });
        if (res.ok) {
          const json = await res.json();
          if (json.success && Array.isArray(json.data) && isMounted) {
            const mapped: CategoryProduct[] = json.data.map(
              (item: {
                id: string;
                title: string;
                price: number;
                originalPrice?: number;
                imageUrl: string;
                rating?: number;
                ratingCount?: number;
                subCategory?: string;
                brand?: string;
                inStock?: boolean;
                stockQuantity?: number;
                order?: number;
              }) => ({
                id: item.id,
                title: item.title,
                price: Number(item.price) || 0,
                originalPrice: Number(item.originalPrice) || Number(item.price) || 0,
                imageUrl: item.imageUrl || "/images/products/cdw400.jpg",
                rating: item.rating || 5,
                ratingCount: item.ratingCount || 0,
                subType: (item.subCategory || "domestic") as
                  | "domestic"
                  | "commercial"
                  | "accessory"
                  | "general",
                brand: item.brand ? item.brand.toUpperCase() : "TUQO",
                inStock: item.inStock !== false,
                stockQuantity: item.stockQuantity,
                order: item.order,
              })
            );
            setProducts(mapped);
          }
        }
      } catch {
        // Ignore
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    load();
    return () => {
      isMounted = false;
    };
  }, [apiUrl]);

  const filteredProducts = useMemo(() => {
    let list = [...products];
    if (filterPrice === "under5k") {
      list = list.filter((p) => p.price < 5000);
    } else if (filterPrice === "5kto15k") {
      list = list.filter((p) => p.price >= 5000 && p.price <= 15000);
    } else if (filterPrice === "above15k") {
      list = list.filter((p) => p.price > 15000);
    }

    if (sortBy === "priceLowHigh") {
      list.sort((a, b) => a.price - b.price);
    } else if (sortBy === "priceHighLow") {
      list.sort((a, b) => b.price - a.price);
    } else if (sortBy === "rating") {
      list.sort((a, b) => b.rating - a.rating);
    }
    return list;
  }, [products, filterPrice, sortBy]);

  const renderStars = (rating: number) => (
    <div className={styles.stars}>
      {[1, 2, 3, 4, 5].map((s) => (
        <svg
          key={s}
          className={styles.starIcon}
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill={s <= rating ? "#ffd300" : "#d1d5db"}
          stroke={s <= rating ? "#ffd300" : "#d1d5db"}
          strokeWidth="1"
        >
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
        </svg>
      ))}
    </div>
  );

  return (
    <>
      <NewHomeHeader />

      <main className={styles.main}>
        <div className={styles.breadcrumbBar}>
          <div className="container">
            <div className={styles.breadcrumbContent}>
              <Link href="/">HOME</Link>
              <span className={styles.separator}>/</span>
              <span className={styles.current}>{breadcrumbLabel}</span>
            </div>
          </div>
        </div>

        <div className="container">
          <div className={styles.categoryBanner}>
            <div className={styles.bannerTopRow}>
              <button
                type="button"
                onClick={() => router.back()}
                className={styles.backButton}
                aria-label="Go Back"
              >
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polyline points="15 18 9 12 15 6"></polyline>
                </svg>
                <span>Back</span>
              </button>
              <span className={styles.bannerSubtitle}>CURATED COLLECTION</span>
            </div>

            <h1 className={styles.bannerTitle}>{title}</h1>

            <div className={styles.bannerFilterRow}>
              <div className={styles.resultsCount}>
                Showing <strong className={styles.countHighlight}>{filteredProducts.length}</strong> of{" "}
                {products.length} Products
              </div>

              <div className={styles.controls}>
                <div className={styles.selectWrapper}>
                  <select
                    value={filterPrice}
                    onChange={(e) => setFilterPrice(e.target.value)}
                    className={styles.selectInput}
                    aria-label="Filter by price"
                  >
                    <option value="all">Price: All Ranges</option>
                    <option value="under5k">Under ₹5,000</option>
                    <option value="5kto15k">₹5,000 – ₹15,000</option>
                    <option value="above15k">Above ₹15,000</option>
                  </select>
                </div>

                <div className={styles.selectWrapper}>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className={styles.selectInput}
                    aria-label="Sort products"
                  >
                    <option value="default">Sort By: Featured</option>
                    <option value="priceLowHigh">Price: Low to High</option>
                    <option value="priceHighLow">Price: High to Low</option>
                    <option value="rating">Customer Rating</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {loading ? (
            <div className={styles.emptyState}>
              <p>Loading products...</p>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className={styles.emptyState}>
              <p>{emptyMessage}</p>
              <Link href="/" className={styles.resetButton}>
                Back to Home
              </Link>
            </div>
          ) : (
            <div className={styles.productGrid}>
              {filteredProducts.map((product) => {
                const discount =
                  product.originalPrice > product.price
                    ? Math.round(
                        ((product.originalPrice - product.price) / product.originalPrice) * 100
                      )
                    : 0;
                const wishlisted = isInWishlist(product.id);
                const isOutOfStock =
                  product.inStock === false ||
                  (typeof product.stockQuantity === "number" && product.stockQuantity <= 0);

                return (
                  <div key={product.id} className={styles.productCard}>
                    {discount > 0 && <span className={styles.discountBadge}>{discount}% OFF</span>}

                    <Link href={`/product/${product.id}`} className={styles.imageLink}>
                      <div className={styles.imageContainer}>
                        <Image
                          src={optimizeProductCard(product.imageUrl)}
                          alt={product.title}
                          width={200}
                          height={170}
                          loading="lazy"
                          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                          className={styles.image}
                          style={{ objectFit: "contain" }}
                        />
                      </div>
                    </Link>

                    <div className={styles.cardDetails}>
                      <div className={styles.ratingRow}>
                        {renderStars(product.rating)}
                        <span className={styles.reviewsCount}>({product.ratingCount} Reviews)</span>
                      </div>

                      <Link href={`/product/${product.id}`} className={styles.titleLink}>
                        <h3 className={styles.productTitle} title={product.title}>
                          {product.title}
                        </h3>
                      </Link>

                      {isOutOfStock && (
                        <div style={{ margin: "2px 0 6px 0" }}>
                          <span
                            style={{
                              fontSize: "11px",
                              fontWeight: "750",
                              color: "#dc2626",
                              background: "#fef2f2",
                              border: "1px solid #fecaca",
                              padding: "1px 6px",
                              borderRadius: "4px",
                              display: "inline-block",
                            }}
                          >
                            ❌ Out of Stock
                          </span>
                        </div>
                      )}

                      <div className={styles.priceBlock}>
                        <span className={styles.price}>
                          ₹{product.price.toLocaleString("en-IN")}.00
                        </span>
                        {product.originalPrice > product.price && (
                          <span className={styles.originalPrice}>
                            ₹{product.originalPrice.toLocaleString("en-IN")}
                          </span>
                        )}
                      </div>

                      <div className={styles.actionRow}>
                        <button
                          type="button"
                          onClick={() => addToCart(product)}
                          disabled={isOutOfStock}
                          className={styles.cartButton}
                          style={
                            isOutOfStock
                              ? { background: "#e2e8f0", color: "#94a3b8", cursor: "not-allowed" }
                              : undefined
                          }
                        >
                          {isOutOfStock ? "Out of Stock" : "Add to Cart"}
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleWishlist(product)}
                          className={`${styles.wishlistButton} ${
                            wishlisted ? styles.wishlisted : ""
                          }`}
                          aria-label={wishlisted ? "Remove from Wishlist" : "Add to Wishlist"}
                        >
                          <svg
                            width="18"
                            height="18"
                            viewBox="0 0 24 24"
                            fill={wishlisted ? "#ef4444" : "none"}
                            stroke={wishlisted ? "#ef4444" : "currentColor"}
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                          </svg>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>

      <NewFooter />
    </>
  );
}
