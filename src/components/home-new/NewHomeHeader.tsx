"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useApp } from "@/context/AppContext";
import { searchProductsAndCategories, CategoryProduct } from "@/data/categories";
import { optimizeGalleryThumbnail } from "@/lib/imageOptimization";
import styles from "./NewHomeHeader.module.css";

interface NavCategory {
  id: string;
  name: string;
  imageUrl?: string;
  subcategories?: Array<{ id: string; name: string; imageUrl?: string }>;
}

interface NavBrand {
  id: string;
  name: string;
  logo?: string;
}

export default function NewHomeHeader() {
  const { cart, wishlist } = useApp();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [isCategoryOpen, setIsCategoryOpen] = useState(false);
  const [isBrandsOpen, setIsBrandsOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const [dbSearchProducts, setDbSearchProducts] = useState<CategoryProduct[]>([]);
  const [dbCategories, setDbCategories] = useState<NavCategory[]>([]);
  const [dbBrands, setDbBrands] = useState<NavBrand[]>([]);

  const searchContainerRef = useRef<HTMLDivElement | null>(null);
  const navContainerRef = useRef<HTMLDivElement | null>(null);

  const totalCartItems = cart.reduce((sum, item) => sum + (item.quantity || 1), 0);

  useEffect(() => {
    let isMounted = true;

    fetch(`/api/categories?_t=${Date.now()}`, { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (!isMounted) return;
        if (data.success && Array.isArray(data.categories)) {
          const mapped: NavCategory[] = data.categories.map((c: {
            id?: string;
            slug?: string;
            name?: string;
            imageUrl?: string;
            image?: string;
            subcategories?: Array<{ id: string; name: string; imageUrl?: string }>;
            subCategories?: Array<{ slug: string; name: string; imageUrl?: string }>;
          }) => {
            const rawSub = c.subcategories || c.subCategories || [];
            return {
              id: c.slug || c.id || "",
              name: c.name || "",
              imageUrl: c.imageUrl || c.image || "",
              subcategories: rawSub.map((s) => ({
                id: (s as { id?: string; slug?: string }).id || (s as { slug?: string }).slug || "",
                name: s.name || "",
                imageUrl: s.imageUrl || "",
              })),
            };
          });
          setDbCategories(mapped);
        }
      })
      .catch(() => {});

    fetch(`/api/brands?_t=${Date.now()}`, { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (!isMounted) return;
        if (data.success && Array.isArray(data.data)) {
          setDbBrands(
            data.data.map((b: { id: string; name: string; logo?: string }) => ({
              id: b.id,
              name: b.name,
              logo: b.logo,
            }))
          );
        }
      })
      .catch(() => {});

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;
    if (!searchQuery.trim() || searchQuery.trim().length < 2) {
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/products?search=${encodeURIComponent(searchQuery.trim())}&limit=4&_t=${Date.now()}`,
          { cache: "no-store" }
        );
        if (res.ok) {
          const json = await res.json();
          if (json.success && Array.isArray(json.data) && isMounted) {
            setDbSearchProducts(
              json.data.map((item: {
                id: string;
                title: string;
                price: number;
                originalPrice?: number;
                imageUrl: string;
                rating?: number;
                ratingCount?: number;
                brand?: string;
                subCategory?: string;
              }) => ({
                id: item.id,
                title: item.title,
                price: item.price,
                originalPrice: item.originalPrice || item.price,
                imageUrl: item.imageUrl,
                rating: item.rating || 5,
                ratingCount: item.ratingCount || 0,
                brand: item.brand ? item.brand.toUpperCase() : "TUQO",
                subType: (item.subCategory || "domestic") as "domestic" | "commercial" | "accessory" | "general",
              }))
            );
          }
        }
      } catch {
        // Fallback to static search
      }
    }, 200);

    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [searchQuery]);

  const liveResults = useMemo(() => {
    if (!searchQuery.trim() || searchQuery.trim().length < 2) {
      return { products: [], categories: [] };
    }
    const q = searchQuery.trim().toLowerCase();
    const res = searchProductsAndCategories(searchQuery);
    const productsList = dbSearchProducts.length > 0 ? dbSearchProducts.slice(0, 4) : res.products.slice(0, 4);
    const matchedDbCats = dbCategories
      .filter((c) => c.name.toLowerCase().includes(q) || c.id.toLowerCase().includes(q))
      .slice(0, 3);
    return {
      products: productsList,
      categories: matchedDbCats,
    };
  }, [searchQuery, dbSearchProducts, dbCategories]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (searchContainerRef.current && !searchContainerRef.current.contains(target)) {
        setIsSearchFocused(false);
      }
      if (navContainerRef.current && !navContainerRef.current.contains(target)) {
        setIsCategoryOpen(false);
        setIsBrandsOpen(false);
      }
    };
    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      setIsSearchFocused(false);
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const quickCategories = dbCategories.slice(0, 6);

  const dbBrandSet = new Set(dbBrands.map((b) => b.id.toLowerCase()));
  const visibleBrands =
    dbBrands.length > 0
      ? dbBrands.map((b) => ({
          ...b,
          logo: (b.logo || "").trim() || `/images/brands/${b.id.toLowerCase()}.png`,
          isAvailableInDb: true,
        }))
      : [
          { id: "tuqo", name: "TUQO", logo: "/images/brands/tuqo.png", isAvailableInDb: dbBrandSet.has("tuqo") },
          { id: "mitsuki", name: "Mitsuki", logo: "/images/brands/mitsuki.png", isAvailableInDb: dbBrandSet.has("mitsuki") },
          { id: "metso", name: "Metso", logo: "/images/brands/metso.png", isAvailableInDb: dbBrandSet.has("metso") },
        ];

  return (
    <header className={styles.headerWrapper}>
      {/* 1. Top Utility & Trust Bar */}
      <div className={styles.topUtilityBar}>
        <div className={`${styles.topUtilityInner} container`}>
          <div className={styles.topSocials}>
            <a
              href="https://www.facebook.com/share/19iTiP4m9P/?mibextid=wwXIfr"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Facebook"
              className={styles.topSocialLink}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
                <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
              </svg>
            </a>
            <a
              href="https://www.instagram.com/skill_store_retail?stkn=MWk2aWxodTYwdDUxaw=="
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
              className={styles.topSocialLink}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
              </svg>
            </a>
            <a
              href="https://wa.me/919500694111"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="WhatsApp"
              className={styles.topSocialLink}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
              </svg>
            </a>
          </div>

          <div className={styles.topTrustLinks}>
            <span>Same-Day Dispatch</span>
            <span className={styles.topDivider}>|</span>
            <span>100% Genuine Products</span>
            <span className={styles.topDivider}>|</span>
            <span>Pan-India Delivery</span>
          </div>

          <a href="tel:+919500694111" className={styles.topPhone}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3">
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
            </svg>
            <span>+91 9500694111</span>
          </a>
        </div>
      </div>

      {/* 2. Main White Header */}
      <div className={styles.mainWhiteHeader}>
        <div className={`${styles.mainWhiteInner} container`}>
          <div className={styles.logoAndBurger}>
            <button
              type="button"
              className={styles.mobileMenuBtn}
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-label="Toggle Menu"
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#132c66" strokeWidth="2.4">
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>
            <Link href="/" className={styles.logoLink}>
              <Image
                src="/images/logos/Skill Store Logo.png"
                alt="Skill Store"
                width={158}
                height={42}
                priority
                className={styles.logoImage}
              />
            </Link>
          </div>

          {/* Search Bar */}
          <div className={styles.searchWrapper} ref={searchContainerRef}>
            <form onSubmit={handleSearchSubmit} className={styles.searchForm}>
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setIsSearchFocused(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setIsSearchFocused(true);
                }}
                placeholder="Search for pressure washer, hoses, nozzles..."
                className={styles.searchInput}
                aria-label="Search products"
              />
              <button type="submit" className={styles.searchBtn} aria-label="Search">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#132c66" strokeWidth="2.6">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
              </button>
            </form>

            {isSearchFocused && searchQuery.trim().length >= 2 && (
              <div className={styles.liveSearchDropdown}>
                {liveResults.products.length > 0 ? (
                  <>
                    {liveResults.products.map((p) => (
                      <Link
                        key={p.id}
                        href={`/product/${p.id}`}
                        onClick={() => setIsSearchFocused(false)}
                        className={styles.liveSearchItem}
                      >
                        <Image
                          src={optimizeGalleryThumbnail(p.imageUrl)}
                          alt={p.title}
                          width={38}
                          height={38}
                          className={styles.liveSearchThumb}
                        />
                        <div className={styles.liveSearchMeta}>
                          <span className={styles.liveSearchTitle}>{p.title}</span>
                          <span className={styles.liveSearchPrice}>₹{(p.price || 0).toLocaleString("en-IN")}</span>
                        </div>
                      </Link>
                    ))}
                    <Link
                      href={`/search?q=${encodeURIComponent(searchQuery.trim())}`}
                      onClick={() => setIsSearchFocused(false)}
                      className={styles.liveSearchSeeAll}
                    >
                      View all results for &ldquo;{searchQuery.trim()}&rdquo; &rarr;
                    </Link>
                  </>
                ) : (
                  <div className={styles.liveSearchEmpty}>No matching products found.</div>
                )}
              </div>
            )}
          </div>

          {/* Account / Wishlist / Cart */}
          <div className={styles.utilityActions}>
            <Link href="/account" className={styles.utilityActionLink}>
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
              <span className={styles.utilityLabel}>My Account</span>
            </Link>

            <Link href="/wishlist" className={styles.utilityActionLink}>
              <div className={styles.iconWithBadge}>
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                </svg>
                {wishlist.length > 0 && <span className={styles.countBadge}>{wishlist.length}</span>}
              </div>
              <span className={styles.utilityLabel}>Wishlist</span>
            </Link>

            <Link href="/cart" className={styles.utilityActionLink}>
              <div className={styles.iconWithBadge}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="9" cy="21" r="1" />
                  <circle cx="20" cy="21" r="1" />
                  <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
                </svg>
                <span className={styles.countBadge}>{totalCartItems}</span>
              </div>
            </Link>
          </div>
        </div>
      </div>

      {/* 3. Navy Primary Navigation Bar */}
      <nav className={styles.navyNavBar} ref={navContainerRef}>
        <div className={`${styles.navyNavInner} container`}>
          {/* Shop by Category Dropdown Button */}
          <div className={styles.categoryDropdownWrap}>
            <button
              type="button"
              onClick={() => {
                setIsCategoryOpen(!isCategoryOpen);
                setIsBrandsOpen(false);
              }}
              className={styles.shopByCatBtn}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
              <span>Shop by Category</span>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6">
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </button>

            {isCategoryOpen && (
              <div className={styles.dropdownMenu}>
                {dbCategories.length > 0 ? (
                  dbCategories.map((cat) => (
                    <Link
                      key={cat.id}
                      href={`/category/${cat.id}`}
                      onClick={() => setIsCategoryOpen(false)}
                      className={styles.dropdownItem}
                    >
                      <span>{cat.name}</span>
                      {cat.subcategories && cat.subcategories.length > 0 && (
                        <span className={styles.dropdownArrow}>&rsaquo;</span>
                      )}
                    </Link>
                  ))
                ) : (
                  <Link href="/categories" onClick={() => setIsCategoryOpen(false)} className={styles.dropdownItem}>
                    Browse All Categories
                  </Link>
                )}
              </div>
            )}
          </div>

          {/* Nav Links */}
          <div className={`${styles.navLinks} ${isMobileMenuOpen ? styles.navLinksOpen : ""}`}>
            <Link href="/" className={`${styles.navLink} ${styles.navLinkActive}`} onClick={() => setIsMobileMenuOpen(false)}>
              Home
            </Link>

            <div className={styles.brandsDropdownWrap}>
              <button
                type="button"
                onClick={() => {
                  setIsBrandsOpen(!isBrandsOpen);
                  setIsCategoryOpen(false);
                }}
                className={styles.navLinkBtn}
              >
                <span>Brands</span>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6">
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </button>

              {isBrandsOpen && (
                <div className={styles.dropdownMenu}>
                  {visibleBrands.map((b) =>
                    b.isAvailableInDb ? (
                      <Link
                        key={b.id}
                        href={`/shop/${b.id.toLowerCase()}`}
                        onClick={() => {
                          setIsBrandsOpen(false);
                          setIsMobileMenuOpen(false);
                        }}
                        className={styles.dropdownItem}
                      >
                        <span className={styles.dropdownBrandLeft}>
                          {b.logo ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={b.logo} alt={b.name} className={styles.dropdownBrandImg} />
                          ) : (
                            <span>{b.name}</span>
                          )}
                        </span>
                        <span className={styles.dropdownArrow}>&rsaquo;</span>
                      </Link>
                    ) : (
                      <a
                        key={b.id}
                        href="#"
                        onClick={(e) => {
                          e.preventDefault();
                          setIsBrandsOpen(false);
                          setIsMobileMenuOpen(false);
                        }}
                        className={styles.dropdownItem}
                        title={`${b.name} - Coming Soon`}
                      >
                        <span className={styles.dropdownBrandLeft}>
                          {b.logo ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={b.logo} alt={b.name} className={styles.dropdownBrandImg} />
                          ) : (
                            <span>{b.name}</span>
                          )}
                        </span>
                      </a>
                    )
                  )}
                </div>
              )}
            </div>

            <Link href="/about" className={styles.navLink} onClick={() => setIsMobileMenuOpen(false)}>
              About Us
            </Link>
            <Link href="/contact" className={styles.navLink} onClick={() => setIsMobileMenuOpen(false)}>
              Contact Us
            </Link>
          </div>
        </div>
      </nav>

      {/* 4. Quick Category Icon Strip */}
      {quickCategories.length > 0 && (
        <div className={styles.quickCatStrip}>
          <div className={`${styles.quickCatInner} container`}>
            {quickCategories.map((cat) => (
              <Link key={cat.id} href={`/category/${cat.id}`} className={styles.quickCatPill}>
                <div className={styles.quickCatIconWrap}>
                  {cat.imageUrl ? (
                    <Image
                      src={optimizeGalleryThumbnail(cat.imageUrl)}
                      alt={cat.name}
                      width={48}
                      height={48}
                      className={styles.quickCatImg}
                    />
                  ) : (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#132c66" strokeWidth="2">
                      <circle cx="12" cy="12" r="3" />
                      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
                    </svg>
                  )}
                </div>
                <span className={styles.quickCatName}>{cat.name}</span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
