import React from "react";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import AnnouncementBar from "@/components/home/AnnouncementBar";
import Header from "@/components/home/Header";
import Footer from "@/components/home/Footer";
import { optimizeProductCard } from "@/lib/imageOptimization";
import { connectToDatabase } from "@/lib/db";
import { Brand, Category } from "@/lib/schemas";
import styles from "./BrandPage.module.css";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type PageProps = {
  params: Promise<{ brand: string }>;
};

function isDarkHexColor(hex: string): boolean {
  const clean = (hex || "").replace("#", "").trim();
  if (clean.length !== 3 && clean.length !== 6) return false;
  const full =
    clean.length === 3
      ? clean.split("").map((c) => c + c).join("")
      : clean;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  if ([r, g, b].some((n) => Number.isNaN(n))) return false;
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.52;
}

export default async function BrandPage({ params }: PageProps) {
  const { brand } = await params;
  const normalizedBrand = brand.toLowerCase();

  let brandName = normalizedBrand.toUpperCase();
  let brandBgColor = "#f8fafc";
  let categoriesList: Array<{ id: string; name: string; link: string; imageUrl: string }> = [];

  try {
    await connectToDatabase();
    
    // Check Brand document in database
    const brandDoc = await Brand.findOne({ id: normalizedBrand }).lean() as {
      name?: string;
      bgColor?: string;
      enabled?: boolean;
    } | null;
    
    if (brandDoc) {
      if (brandDoc.enabled === false) {
        notFound();
      }
      brandName = brandDoc.name || normalizedBrand.toUpperCase();
      if (brandDoc.bgColor && brandDoc.bgColor.trim()) {
        brandBgColor = brandDoc.bgColor.trim();
      }
    } else {
      notFound();
    }

    // Fetch DB categories for this brand
    const dbCategories = await Category.find({ brand: normalizedBrand }).sort({ order: 1, createdAt: -1 }).lean();

    if (dbCategories && dbCategories.length > 0) {
      categoriesList = dbCategories.map((c) => ({
        id: (c as { id: string }).id,
        name: (c as { name: string }).name,
        link: (c as { link?: string; id: string }).link || `/category/${(c as { id: string }).id}`,
        imageUrl: (c as { imageUrl: string }).imageUrl,
      }));
    }
  } catch (error) {
    console.error("Error loading brand page data:", error);
    notFound();
  }

  const isDarkBg = isDarkHexColor(brandBgColor);

  return (
    <>
      <AnnouncementBar />
      <Header />
      
      <main className={styles.main} style={{ backgroundColor: brandBgColor }}>
        {/* Sky Blue Breadcrumb Bar */}
        <div className={styles.breadcrumbBar}>
          <div className="container">
            <div className={styles.breadcrumbContent}>
              <Link href="/">HOME</Link>
              <span className={styles.separator}>/</span>
              <span className={styles.activeBrand}>{brandName.toUpperCase()}</span>
              <span className={styles.separator}>/</span>
              <span>CATEGORY</span>
            </div>
          </div>
        </div>

        <div className="container">
          {/* Main Title Section */}
          <div className={styles.titleContainer}>
            <span
              className={styles.subtitle}
              style={isDarkBg ? { color: "#ffd300" } : undefined}
            >
              EXPLORE THE RANGE
            </span>
            <h1
              className={styles.title}
              style={isDarkBg ? { color: "#ffffff" } : undefined}
            >
              CATEGORIES
            </h1>
            <div className={styles.titleUnderline}></div>
          </div>

          {/* Premium Categories Grid */}
          {categoriesList.length === 0 ? (
            <div
              style={{
                textAlign: "center",
                padding: "60px 20px",
                color: isDarkBg ? "#e2e8f0" : "#64748b",
              }}
            >
              <p style={{ fontSize: "1.1rem", marginBottom: "16px" }}>
                No categories available for {brandName} at the moment.
              </p>
              <Link
                href="/categories"
                style={{
                  color: isDarkBg ? "#ffd300" : "#0284c7",
                  fontWeight: 600,
                  textDecoration: "underline",
                }}
              >
                Browse All Categories
              </Link>
            </div>
          ) : (
            <div className={styles.grid}>
              {categoriesList.map((category) => (
                <Link 
                  href={category.link} 
                  key={category.id} 
                  className={styles.categoryCard}
                  style={
                    isDarkBg
                      ? {
                          background: "#ffffff",
                          borderColor: "rgba(255, 255, 255, 0.16)",
                          boxShadow: "0 12px 28px rgba(0, 0, 0, 0.28)",
                        }
                      : undefined
                  }
                >
                  <div className={styles.imageContainer}>
                    <Image
                      src={optimizeProductCard(category.imageUrl)}
                      alt={category.name}
                      width={180}
                      height={180}
                      loading="lazy"
                      className={styles.image}
                      style={{ objectFit: "contain" }}
                    />
                  </div>
                  <h3 className={styles.categoryName}>{category.name}</h3>
                  <div className={styles.arrowLink}>
                    <span>EXPLORE</span>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="5" y1="12" x2="19" y2="12"></line>
                      <polyline points="12 5 19 12 12 19"></polyline>
                    </svg>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </main>

      <Footer />
    </>
  );
}
