"use client";

import React, { useState, useMemo, useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useParams } from "next/navigation";
import NewHomeHeader from "@/components/home-new/NewHomeHeader";
import NewFooter from "@/components/home-new/NewFooter";
import { useApp } from "@/context/AppContext";
import { optimizeProductDetail, optimizeGalleryThumbnail, optimizeProductCard } from "@/lib/imageOptimization";
import { getProductById, getAllCatalogProducts } from "@/data/categories";
import { HOME_PRODUCTS } from "@/data/home";
import styles from "./ProductPage.module.css";

interface ReviewItem {
  _id: string;
  productId: string;
  productTitle?: string;
  userName: string;
  userEmail?: string;
  rating: number;
  title?: string;
  comment: string;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
}

interface ProductVariant {
  id?: string;
  sku?: string;
  name?: string;
  type?: string;
  degree?: string;
  size?: string;
  style?: string;
  price?: number;
  originalPrice?: number;
  inStock?: boolean;
  stockQuantity?: number;
  imageUrl?: string;
  gallery?: string[];
  title?: string;
  description?: string[] | string;
  specifications?: string[] | string;
  whatsInBox?: string[] | string;
}

interface ProductData {
  id: string;
  productType?: "simple" | "variation";
  variationHeading?: string;
  title: string;
  price: number;
  originalPrice: number;
  imageUrl: string;
  videoUrl?: string;
  gallery?: string[];
  rating: number;
  ratingCount: number;
  brand?: string;
  category?: string;
  categorySlug?: string;
  categoryName?: string;
  subCategory?: string;
  subType?: "domestic" | "commercial" | "accessory" | "general";
  description?: string[] | string;
  specifications?: string[] | string;
  whatsInBox?: string[] | string;
  inStock?: boolean;
  stockQuantity?: number;
  degrees?: string[];
  sizes?: string[];
  styles?: string[];
  variants?: ProductVariant[];
}

export default function ProductDetailClient({ initialId }: { initialId?: string }) {
  const urlParams = useParams();
  const rawId = initialId || (urlParams?.id ? (Array.isArray(urlParams.id) ? urlParams.id[0] : urlParams.id) : "");
  const id = decodeURIComponent(rawId || "").trim();
  const router = useRouter();
  const { addToCart, toggleWishlist, isInWishlist, recentlyViewed, addRecentlyViewed } = useApp();

  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [product, setProduct] = useState<ProductData | null>(null);
  const [selectedImage, setSelectedImage] = useState<string>("");
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [openAccordion, setOpenAccordion] = useState<"description" | "specification" | "box" | null>("description");
  const [shareCopied, setShareCopied] = useState(false);
  const [visibleCoupons, setVisibleCoupons] = useState<Array<{
    code: string;
    description?: string;
    discountType: "percentage" | "flat";
    discountValue: number;
    minOrderAmount?: number;
  }>>([]);
  const [copiedCouponCode, setCopiedCouponCode] = useState<string | null>(null);

  useEffect(() => {
    if (!product?.id) return;
    let isMounted = true;
    fetch(`/api/coupons?productId=${encodeURIComponent(product.id)}&_t=${Date.now()}`, { cache: "no-store" })
      .then((res) => res.json())
      .then((json) => {
        if (!isMounted) return;
        if (json.success && Array.isArray(json.coupons)) {
          setVisibleCoupons(json.coupons);
        }
      })
      .catch(() => {});
    return () => {
      isMounted = false;
    };
  }, [product?.id]);
  const recentSliderRef = useRef<HTMLDivElement>(null);

  const scrollRecentSlider = (direction: "left" | "right") => {
    if (recentSliderRef.current) {
      const scrollAmount = direction === "left" ? -240 : 240;
      recentSliderRef.current.scrollBy({ left: scrollAmount, behavior: "smooth" });
    }
  };

  const filteredRecent = useMemo(() => {
    return recentlyViewed.filter((item) => item.id !== id);
  }, [recentlyViewed, id]);

  // Variant selection states
  const [selectedDegree, setSelectedDegree] = useState<string>("");
  const [selectedSize, setSelectedSize] = useState<string>("");
  const [selectedStyle, setSelectedStyle] = useState<string>("");
  const [selectedCustomVariant, setSelectedCustomVariant] = useState<string>("");
  const [selectedVariationIdx, setSelectedVariationIdx] = useState<number>(0);

  // Helper to find image associated with a variant
  const findVariantImage = (type: "degree" | "size" | "style" | "general", value: string): string | null => {
    if (!product?.variants || !value) return null;
    const valLower = value.toLowerCase().trim();
    const matched = product.variants.find((v) => {
      const nameMatch = v.name && v.name.toLowerCase().trim() === valLower;
      const degMatch = v.degree && v.degree.toLowerCase().trim() === valLower;
      const sizeMatch = v.size && v.size.toLowerCase().trim() === valLower;
      const styleMatch = v.style && v.style.toLowerCase().trim() === valLower;
      return nameMatch || degMatch || sizeMatch || styleMatch;
    });
    return matched?.imageUrl && matched.imageUrl.trim() ? matched.imageUrl.trim() : null;
  };

  // When user clicks a variant pill, select it and update product display image if variant has an image
  const handleSelectVariant = (type: "degree" | "size" | "style" | "general", value: string) => {
    if (type === "degree") setSelectedDegree(value);
    if (type === "size") setSelectedSize(value);
    if (type === "style") setSelectedStyle(value);
    if (type === "general") setSelectedCustomVariant(value);

    const variantImg = findVariantImage(type, value);
    if (variantImg) {
      setSelectedImage(variantImg);
    }
  };

  // Live reviews state
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewSuccessMsg, setReviewSuccessMsg] = useState("");
  const [reviewForm, setReviewForm] = useState({
    userName: "",
    userEmail: "",
    rating: 5,
    title: "",
    comment: "",
  });

  // Fetch live product & reviews from MongoDB with static catalog fallback
  useEffect(() => {
    let isMounted = true;
    async function loadData() {
      const cleanId = decodeURIComponent(id || "").trim();
      if (!cleanId) return;

      let foundData: Record<string, unknown> | null = null;

      try {
        const [prodRes, revRes] = await Promise.all([
          fetch(`/api/products/${encodeURIComponent(cleanId)}`),
          fetch(`/api/reviews?productId=${encodeURIComponent(cleanId)}`),
        ]);

        if (prodRes.ok) {
          const json = await prodRes.json();
          if (json.success && json.data) {
            foundData = json.data;
          }
        }

        if (revRes.ok) {
          const revJson = await revRes.json();
          if (isMounted && revJson.reviews && Array.isArray(revJson.reviews)) {
            setReviews(revJson.reviews);
          }
        }
      } catch (err) {
        console.warn("API product fetch error, checking client fallback:", err);
      }

      // If not retrieved from API, check local static catalog
      if (!foundData) {
        const staticProd = getProductById(cleanId);
        if (staticProd) {
          foundData = {
            id: staticProd.id,
            title: staticProd.title,
            price: staticProd.price,
            originalPrice: staticProd.originalPrice,
            imageUrl: staticProd.imageUrl,
            rating: staticProd.rating,
            ratingCount: staticProd.ratingCount,
            brand: staticProd.brand || "TUQO",
            category: staticProd.categorySlug || "high-pressure-washer",
            categoryName: staticProd.categoryName || "High Pressure Washer",
            subCategory: staticProd.subType || "domestic",
            inStock: staticProd.inStock !== false,
            stockQuantity: staticProd.stockQuantity ?? 10,
          };
        } else {
          const allStatic = [...getAllCatalogProducts(), ...HOME_PRODUCTS];
          const normTarget = cleanId.replace(/[-_\s]+/g, "").toLowerCase();
          const targetSlug = cleanId
            .toLowerCase()
            .replace(/[^\w\s-]/g, "")
            .trim()
            .replace(/[-\s]+/g, "-");

          const matched = allStatic.find((p) => {
            const pId = (p.id || "").toLowerCase();
            const pNorm = (p.id || "").replace(/[-_\s]+/g, "").toLowerCase();
            const pTitle = (p.title || "").toLowerCase();
            const pSlug = pTitle
              .replace(/[^\w\s-]/g, "")
              .trim()
              .replace(/[-\s]+/g, "-");

            return (
              pId === cleanId.toLowerCase() ||
              pNorm === normTarget ||
              pSlug === targetSlug ||
              pTitle.includes(cleanId.toLowerCase()) ||
              cleanId.toLowerCase().includes(pNorm)
            );
          });
          if (matched) {
            foundData = {
              id: matched.id,
              title: matched.title,
              price: matched.price,
              originalPrice: matched.originalPrice || matched.price,
              imageUrl: matched.imageUrl,
              rating: matched.rating || 5,
              ratingCount: matched.ratingCount || 0,
              brand: matched.brand || "TUQO",
              category: "high-pressure-washer",
              categoryName: "High Pressure Washer",
              subCategory: matched.subType || "domestic",
              inStock: matched.inStock !== false,
              stockQuantity: matched.stockQuantity ?? 10,
            };
          }
        }
      }

      if (foundData && isMounted) {
        const d = foundData;
        const normalized: ProductData = {
          id: String(d.id || cleanId),
          productType: d.productType === "variation" ? "variation" : "simple",
          variationHeading: d.variationHeading ? String(d.variationHeading).trim() : "Select Variation",
          title: String(d.title || ""),
          price: Number(d.price) || 0,
          originalPrice: Number(d.originalPrice) || Number(d.price) || 0,
          imageUrl: String(d.imageUrl || "/images/products/cdw400.jpg"),
          videoUrl: String(d.videoUrl || ""),
          gallery: Array.isArray(d.gallery) ? d.gallery : [],
          rating: Number(d.rating) || 5,
          ratingCount: Number(d.ratingCount) || 0,
          brand: d.brand ? String(d.brand).toUpperCase() : "TUQO",
          category: String(d.category || "high-pressure-washer"),
          categorySlug: d.category ? String(d.category).toLowerCase().replace(/\s+/g, "-") : "high-pressure-washer",
          categoryName: d.categoryName ? String(d.categoryName).toUpperCase() : (d.category ? String(d.category).toUpperCase() : "MACHINERY"),
          subCategory: String(d.subCategory || "domestic"),
          description: d.description ? (Array.isArray(d.description) ? d.description : [String(d.description)]) : [],
          specifications: d.specifications ? (Array.isArray(d.specifications) ? d.specifications : [String(d.specifications)]) : [],
          whatsInBox: d.whatsInBox ? (Array.isArray(d.whatsInBox) ? d.whatsInBox : [String(d.whatsInBox)]) : [],
          inStock: d.inStock !== false,
          stockQuantity: typeof d.stockQuantity === "number" ? d.stockQuantity : 10,
          degrees: Array.isArray(d.degrees) ? d.degrees : [],
          sizes: Array.isArray(d.sizes) ? d.sizes : [],
          styles: Array.isArray(d.styles) ? d.styles : [],
          variants: Array.isArray(d.variants) ? d.variants : [],
        };

        setProduct(normalized);
        let initialImage = normalized.imageUrl;

        // For Variation Products, load directly with Variation #1 (index 0)
        if (normalized.productType === "variation" && normalized.variants && normalized.variants.length > 0) {
          setSelectedVariationIdx(0);
          if (normalized.variants[0]?.imageUrl) {
            initialImage = normalized.variants[0].imageUrl;
          }
        }

        if (normalized.degrees && normalized.degrees.length > 0) {
          const d0 = normalized.degrees[0];
          setSelectedDegree(d0);
          const matchedV = normalized.variants?.find((v) => (v.name && v.name.toLowerCase() === d0.toLowerCase()) || (v.degree && v.degree.toLowerCase() === d0.toLowerCase()));
          if (matchedV?.imageUrl) initialImage = matchedV.imageUrl;
        }
        if (normalized.sizes && normalized.sizes.length > 0) {
          const s0 = normalized.sizes[0];
          setSelectedSize(s0);
          const matchedV = normalized.variants?.find((v) => (v.name && v.name.toLowerCase() === s0.toLowerCase()) || (v.size && v.size.toLowerCase() === s0.toLowerCase()));
          if (matchedV?.imageUrl) initialImage = matchedV.imageUrl;
        }
        if (normalized.styles && normalized.styles.length > 0) {
          const st0 = normalized.styles[0];
          setSelectedStyle(st0);
          const matchedV = normalized.variants?.find((v) => (v.name && v.name.toLowerCase() === st0.toLowerCase()) || (v.style && v.style.toLowerCase() === st0.toLowerCase()));
          if (matchedV?.imageUrl) initialImage = matchedV.imageUrl;
        }
        if (normalized.variants && normalized.variants.length > 0) {
          const generalV = normalized.variants.find((v) => v.type === "general" || (!v.degree && !v.size && !v.style));
          if (generalV && generalV.name) {
            setSelectedCustomVariant(generalV.name);
            if (generalV.imageUrl) initialImage = generalV.imageUrl;
          }
        }

        setSelectedImage(initialImage);
        setNotFound(false);
        addRecentlyViewed({
          id: normalized.id,
          title: normalized.title,
          price: normalized.price,
          originalPrice: normalized.originalPrice,
          imageUrl: normalized.imageUrl,
          rating: normalized.rating,
          ratingCount: normalized.ratingCount,
        });
      } else if (isMounted) {
        setNotFound(true);
      }

      if (isMounted) {
        setLoading(false);
      }
    }

    loadData();

    return () => {
      isMounted = false;
    };
  }, [id]);


  // Submit review handler
  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewForm.userName.trim() || !reviewForm.comment.trim()) {
      alert("Please provide your name and review comment.");
      return;
    }

    setSubmittingReview(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: id,
          productTitle: product?.title || id,
          userName: reviewForm.userName,
          userEmail: reviewForm.userEmail,
          rating: reviewForm.rating,
          title: reviewForm.title,
          comment: reviewForm.comment,
        }),
      });

      if (res.ok) {
        setReviewSuccessMsg("Thank you! Your review has been submitted and will appear once approved by the admin.");
        setReviewForm({ userName: "", userEmail: "", rating: 5, title: "", comment: "" });
        setTimeout(() => {
          setIsReviewModalOpen(false);
          setReviewSuccessMsg("");
        }, 3000);
      } else {
        const data = await res.json();
        alert(data.error || "Failed to submit review.");
      }
    } catch {
      alert("Error submitting review. Please try again.");
    } finally {
      setSubmittingReview(false);
    }
  };

  const isFavourite = product ? isInWishlist(product.id) : false;

  // Active Matched Variant based on selections
  const activeMatchedVariant = useMemo(() => {
    if (!product?.variants || !Array.isArray(product.variants) || product.variants.length === 0) {
      return null;
    }
    if (product.productType === "variation") {
      return product.variants[selectedVariationIdx] || product.variants[0] || null;
    }
    return product.variants.find((v) => {
      const vName = (v.name || "").trim().toLowerCase();
      if (selectedDegree && (vName === selectedDegree.toLowerCase() || (v.degree && v.degree.toLowerCase() === selectedDegree.toLowerCase()))) {
        return true;
      }
      if (selectedSize && (vName === selectedSize.toLowerCase() || (v.size && v.size.toLowerCase() === selectedSize.toLowerCase()))) {
        return true;
      }
      if (selectedStyle && (vName === selectedStyle.toLowerCase() || (v.style && v.style.toLowerCase() === selectedStyle.toLowerCase()))) {
        return true;
      }
      if (selectedCustomVariant && vName === selectedCustomVariant.toLowerCase()) {
        return true;
      }
      return false;
    }) || null;
  }, [product, selectedVariationIdx, selectedDegree, selectedSize, selectedStyle, selectedCustomVariant]);

  const activePrice = activeMatchedVariant?.price && activeMatchedVariant.price > 0 ? activeMatchedVariant.price : (product?.price || 0);
  const activeOriginalPrice =
    activeMatchedVariant?.originalPrice && activeMatchedVariant.originalPrice > 0
      ? Math.max(activeMatchedVariant.originalPrice, activePrice)
      : (product ? Math.max(product.originalPrice || 0, activePrice) : activePrice);
  const displayTitle =
    product?.productType === "variation" && activeMatchedVariant
      ? (activeMatchedVariant.title || activeMatchedVariant.name || product.title)
      : (product?.title || "");
  const savings = product ? Math.max(0, activeOriginalPrice - activePrice) : 0;
  const savingsPercent = activeOriginalPrice > 0 && savings > 0 ? Math.round((savings / activeOriginalPrice) * 100) : 0;

  // Selected variant configuration
  const currentVariant = useMemo(() => {
    if (!product) return undefined;
    const variantLabel = activeMatchedVariant?.name || selectedDegree || selectedSize || selectedStyle || selectedCustomVariant || "";
    const hasVar =
      Boolean(variantLabel) ||
      (product.degrees && product.degrees.length > 0) ||
      (product.sizes && product.sizes.length > 0) ||
      (product.styles && product.styles.length > 0);
    if (!hasVar) return undefined;
    return {
      name: variantLabel || undefined,
      degree: selectedDegree || undefined,
      size: selectedSize || undefined,
      style: selectedStyle || undefined,
    };
  }, [product, activeMatchedVariant, selectedDegree, selectedSize, selectedStyle, selectedCustomVariant]);

  // Gallery thumbnails
  const gallery = useMemo(() => {
    if (!product) return [];
    const list: string[] = [];

    // For Variation Products, show ONLY the selected variation's own main image + gallery images
    if (product.productType === "variation" && activeMatchedVariant) {
      if (activeMatchedVariant.imageUrl) list.push(activeMatchedVariant.imageUrl);
      if (Array.isArray(activeMatchedVariant.gallery)) {
        activeMatchedVariant.gallery.forEach((img) => {
          if (img && !list.includes(img)) list.push(img);
        });
      }
      if (list.length > 0) return list;
    }

    if (product.imageUrl) list.push(product.imageUrl);
    if (product.gallery && Array.isArray(product.gallery)) {
      product.gallery.forEach((img) => {
        if (img && !list.includes(img)) list.push(img);
      });
    }

    // Include variant images in gallery if not already present (for simple products only)
    if (product.productType !== "variation" && product.variants && Array.isArray(product.variants)) {
      product.variants.forEach((v) => {
        if (v.imageUrl && !list.includes(v.imageUrl)) {
          list.push(v.imageUrl);
        }
      });
    }

    return list;
  }, [product, activeMatchedVariant]);

  const handleNextImage = () => {
    if (!gallery.length) return;
    const currentIndex = gallery.indexOf(selectedImage);
    const nextIndex = (currentIndex + 1) % gallery.length;
    setSelectedImage(gallery[nextIndex]);
  };

  const handlePrevImage = () => {
    if (!gallery.length) return;
    const currentIndex = gallery.indexOf(selectedImage);
    const prevIndex = (currentIndex - 1 + gallery.length) % gallery.length;
    setSelectedImage(gallery[prevIndex]);
  };

  // Convert description to string array (uses active variation's description for Variation Products)
  const descItems = useMemo(() => {
    if (!product) return [];
    const varDesc = product.productType === "variation" ? activeMatchedVariant?.description : undefined;
    if (Array.isArray(varDesc) && varDesc.length > 0) return varDesc.filter(Boolean);
    if (typeof varDesc === "string" && varDesc.trim()) return varDesc.split("\n").map((s) => s.trim()).filter(Boolean);
    if (Array.isArray(product.description) && product.description.length > 0) {
      return product.description.filter(Boolean);
    }
    if (typeof product.description === "string" && product.description.trim()) {
      return product.description.split("\n").map((s) => s.trim()).filter(Boolean);
    }
    return [
      "HIGH PERFORMANCE OUTPUT - Precision-engineered machinery for professional use.",
      "VERSATILE & RELIABLE - Equipped for robust multi-purpose operation.",
      "PORTABLE & ERGONOMIC - Designed for convenient handling and hassle-free operation."
    ];
  }, [product, activeMatchedVariant]);

  const specItems = useMemo(() => {
    if (!product) return [];
    const varSpec = product.productType === "variation" ? activeMatchedVariant?.specifications : undefined;
    if (Array.isArray(varSpec) && varSpec.length > 0) return varSpec.filter(Boolean);
    if (typeof varSpec === "string" && varSpec.trim()) return varSpec.split("\n").map((s) => s.trim()).filter(Boolean);
    if (Array.isArray(product.specifications) && product.specifications.length > 0) {
      return product.specifications.filter(Boolean);
    }
    if (typeof product.specifications === "string" && product.specifications.trim()) {
      return product.specifications.split("\n").map((s) => s.trim()).filter(Boolean);
    }
    return [
      `Brand: ${product.brand || "SkillStore"}`,
      `Model SKU: ${activeMatchedVariant?.sku || product.id}`,
      `Category: ${product.categoryName || "Machinery"}`,
      "Operating Voltage: 220V - 240V / 50Hz",
      "Warranty: 1 Year Official Manufacturer Warranty"
    ];
  }, [product, activeMatchedVariant]);

  const boxItems = useMemo(() => {
    if (!product) return [];
    const varBox = product.productType === "variation" ? activeMatchedVariant?.whatsInBox : undefined;
    if (Array.isArray(varBox) && varBox.length > 0) return varBox.filter(Boolean);
    if (typeof varBox === "string" && varBox.trim()) return varBox.split("\n").map((s) => s.trim()).filter(Boolean);
    if (Array.isArray(product.whatsInBox) && product.whatsInBox.length > 0) {
      return product.whatsInBox.filter(Boolean);
    }
    if (typeof product.whatsInBox === "string" && product.whatsInBox.trim()) {
      return product.whatsInBox.split("\n").map((s) => s.trim()).filter(Boolean);
    }
    return [
      `1x ${displayTitle || product.title}`,
      "1x Accessories / Fittings Set",
      "1x User Instruction Manual & Warranty Card"
    ];
  }, [product, activeMatchedVariant, displayTitle]);

  // Live rating calculation from approved reviews if available
  const displayRating = useMemo(() => {
    if (reviews.length > 0) {
      const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
      return (sum / reviews.length).toFixed(1);
    }
    return product ? (product.rating || 5).toFixed(1) : "5.0";
  }, [reviews, product]);

  const totalReviewsCount = useMemo(() => {
    if (reviews.length > 0) return reviews.length;
    return product?.ratingCount || 0;
  }, [reviews, product]);

  const availableStock = useMemo(() => {
    if (!product) return 0;
    if (activeMatchedVariant && typeof activeMatchedVariant.stockQuantity === "number") {
      return activeMatchedVariant.inStock !== false ? activeMatchedVariant.stockQuantity : 0;
    }
    if (typeof product.stockQuantity === "number") {
      return product.inStock !== false ? product.stockQuantity : 0;
    }
    return product.inStock !== false ? 10 : 0;
  }, [product, activeMatchedVariant]);

  const isInStock = Boolean(product?.inStock !== false && availableStock > 0);
  const maxAllowedQty = Math.max(1, availableStock);

  // Loading state
  if (loading) {
    return (
      <>
        <NewHomeHeader />
        <main className={styles.main}>
          <div className="container" style={{ padding: "80px 20px", textAlign: "center" }}>
            <div style={{ display: "inline-block", width: "40px", height: "40px", border: "4px solid #e2e8f0", borderTopColor: "#132c66", borderRadius: "50%", animation: "spin 1s linear infinite" }}></div>
            <p style={{ marginTop: "16px", color: "#64748b", fontWeight: 600 }}>Loading product details...</p>
          </div>
        </main>
        <NewFooter />
      </>
    );
  }

  // Not Found / Deleted Product Screen
  if (notFound || !product) {
    return (
      <>
        <NewHomeHeader />
        <main className={styles.main}>
          <div className="container">
            <div className={styles.notFoundContainer}>
              <h1 className={styles.notFoundTitle}>Product Not Found</h1>
              <p className={styles.notFoundText}>
                The product you are looking for has been removed, deleted, or is no longer available.
              </p>
              <Link href="/categories" className={styles.notFoundBtn}>
                Browse All Categories &amp; Products
              </Link>
            </div>
          </div>
        </main>
        <NewFooter />
      </>
    );
  }

  return (
    <>
      <NewHomeHeader />

      <main className={styles.main}>
        {/* Sky Blue Breadcrumb Banner */}
        <div className={styles.breadcrumbBar}>
          <div className="container">
            <div className={styles.breadcrumbContent}>
              <Link href="/">HOME</Link>
              <span className={styles.separator}>/</span>
              <Link href="/categories">CATEGORIES</Link>
              <span className={styles.separator}>/</span>
              <Link href={`/category/${product.categorySlug || "high-pressure-washer"}`}>
                {(product.categoryName || "PRODUCTS").toUpperCase()}
              </Link>
              <span className={styles.separator}>/</span>
              <span className={styles.activePath}>{product.title}</span>
            </div>
          </div>
        </div>

        <div className="container">
          {/* Main Info Columns */}
          <div className={styles.productBlock}>
            {/* Left Column: Image Gallery */}
            <div className={styles.galleryColumn}>
              <div className={styles.mainImageWrapper}>
                {gallery.length > 1 && (
                  <button onClick={handlePrevImage} className={styles.galleryArrowLeft} aria-label="Previous image">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="15 18 9 12 15 6"></polyline>
                    </svg>
                  </button>
                )}
                <div 
                  className={styles.mainImageContainer}
                  onClick={() => setIsLightboxOpen(true)}
                  title="Click to view full image in high resolution"
                >
                  <Image
                    src={optimizeProductDetail(selectedImage || product.imageUrl)}
                    alt={product.title}
                    width={400}
                    height={400}
                    className={styles.mainImage}
                    priority
                    sizes="(max-width: 768px) 100vw, 50vw"
                    style={{ objectFit: "contain" }}
                  />
                  <div className={styles.zoomHintBadge}>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="11" cy="11" r="8"></circle>
                      <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                      <line x1="11" y1="8" x2="11" y2="14"></line>
                      <line x1="8" y1="11" x2="14" y2="11"></line>
                    </svg>
                    <span>Click to Zoom</span>
                  </div>
                </div>
                {gallery.length > 1 && (
                  <button onClick={handleNextImage} className={styles.galleryArrowRight} aria-label="Next image">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="9 18 15 12 9 6"></polyline>
                    </svg>
                  </button>
                )}
              </div>

              {/* Thumbnails row (Only show when multiple images exist) */}
              {gallery.length > 1 && (
                <div className={styles.thumbnailsWrapper}>
                  <div className={styles.thumbnailsGrid}>
                    {gallery.filter(Boolean).map((img, index) => (
                      <button
                        key={index}
                        onClick={() => setSelectedImage(img)}
                        className={`${styles.thumbnailCard} ${(selectedImage || product.imageUrl) === img ? styles.activeThumbnail : ""}`}
                        aria-label={`View image ${index + 1}`}
                      >
                        <Image
                          src={optimizeGalleryThumbnail(img)}
                          alt={`Thumbnail ${index + 1}`}
                          width={60}
                          height={60}
                          loading="lazy"
                          className={styles.thumbnailImg}
                          style={{ objectFit: "contain" }}
                        />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right Column: Details & Actions */}
            <div className={styles.infoColumn}>
              <div className={styles.headerRow}>
                <h1 className={styles.productTitle}>
                  {displayTitle}
                </h1>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", flexShrink: 0, position: "relative" }}>
                  <button
                    type="button"
                    onClick={async () => {
                      const shareUrl =
                        typeof window !== "undefined"
                          ? `${window.location.origin}/product/${encodeURIComponent(product.id)}`
                          : "";
                      const shareText = `${product.title} — ₹${activePrice.toLocaleString("en-IN")} on Skill Store`;
                      if (typeof navigator !== "undefined" && navigator.share) {
                        try {
                          await navigator.share({
                            title: product.title,
                            text: shareText,
                            url: shareUrl,
                          });
                          return;
                        } catch {
                          // User cancelled or share failed; fallback to copy
                        }
                      }
                      if (typeof navigator !== "undefined" && navigator.clipboard && shareUrl) {
                        try {
                          await navigator.clipboard.writeText(shareUrl);
                          setShareCopied(true);
                          setTimeout(() => setShareCopied(false), 2200);
                        } catch {
                          // Ignore clipboard error
                        }
                      }
                    }}
                    className={styles.shareBtn}
                    aria-label="Share product"
                    title="Share this product"
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#132c66" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="18" cy="5" r="3"></circle>
                      <circle cx="6" cy="12" r="3"></circle>
                      <circle cx="18" cy="19" r="3"></circle>
                      <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line>
                      <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line>
                    </svg>
                  </button>
                  {shareCopied && (
                    <span
                      style={{
                        position: "absolute",
                        top: "100%",
                        right: 0,
                        marginTop: "6px",
                        background: "#132c66",
                        color: "#ffd300",
                        fontSize: "11px",
                        fontWeight: 800,
                        padding: "4px 8px",
                        borderRadius: "6px",
                        whiteSpace: "nowrap",
                        zIndex: 20,
                        boxShadow: "0 4px 12px rgba(15,23,42,0.18)",
                      }}
                    >
                      ✓ Link Copied!
                    </span>
                  )}
                  <button 
                    onClick={() => toggleWishlist({
                      id: product.id,
                      title: product.title,
                      price: product.price,
                      imageUrl: product.imageUrl
                    })} 
                    className={styles.shareBtn} 
                    aria-label="Add to wishlist"
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill={isFavourite ? "#ef4444" : "none"} stroke={isFavourite ? "#ef4444" : "#132c66"} strokeWidth="2">
                      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                    </svg>
                  </button>
                </div>
              </div>

              {/* In Stock / Out of Stock status & Available Pieces & Dynamic SKU */}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "8px", marginBottom: "12px" }}>
                {isInStock ? (
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "13px", fontWeight: 700, color: "#16a34a", background: "#ecfdf5", padding: "4px 10px", borderRadius: "6px", border: "1px solid #a7f3d0" }}>
                    <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#16a34a" }}></span>
                    In Stock &bull; Ready to Dispatch
                  </span>
                ) : (
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "13px", fontWeight: 700, color: "#dc2626", background: "#fef2f2", padding: "4px 10px", borderRadius: "6px", border: "1px solid #fecaca" }}>
                    <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#dc2626" }}></span>
                    Currently Out of Stock
                  </span>
                )}

                {/* Active SKU code badge */}
                <span style={{ fontSize: "12px", fontWeight: 750, color: "#475569", background: "#f1f5f9", padding: "3px 10px", borderRadius: "6px", border: "1px solid #e2e8f0" }}>
                  SKU: <strong style={{ color: "#132c66" }}>{activeMatchedVariant?.sku || product.id}</strong>
                </span>
              </div>

              {/* Price block */}
              <div className={styles.priceContainer}>
                {activeOriginalPrice > activePrice && (
                  <span className={styles.originalPrice}>Rs. {activeOriginalPrice.toLocaleString("en-IN")}.00</span>
                )}
                <span className={styles.currentPrice}>Rs. {activePrice.toLocaleString("en-IN")}.00</span>
                {savings > 0 && (
                  <span className={styles.savingsTag}>You Save : Rs. {savings.toLocaleString("en-IN")} ({savingsPercent}%)</span>
                )}
              </div>

              {/* Review summary */}
              <div className={styles.ratingsRow}>
                <div className={styles.stars}>
                  {[1, 2, 3, 4, 5].map((s) => (
                    <svg key={s} width="16" height="16" viewBox="0 0 24 24" fill={s <= Math.round(Number(displayRating)) ? "#ffd300" : "#d1d5db"} stroke={s <= Math.round(Number(displayRating)) ? "#ffd300" : "#d1d5db"} strokeWidth="1">
                      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
                    </svg>
                  ))}
                </div>
                <span className={styles.reviewsCount}>({totalReviewsCount} Verified Customer {totalReviewsCount === 1 ? "Review" : "Reviews"})</span>
              </div>

              {/* Variant Selectors: Degree, Size, Style & Custom Variants (Simple products only) */}
              {product.productType !== "variation" &&
                ((product.degrees && product.degrees.length > 0) ||
                (product.sizes && product.sizes.length > 0) ||
                (product.styles && product.styles.length > 0) ||
                (product.variants && product.variants.length > 0)) && (
                <div className={styles.variantsContainer}>
                  {/* Degree Selector */}
                  {product.degrees && product.degrees.length > 0 && (
                    <div className={styles.variantGroup}>
                      <span className={styles.variantLabel}>
                        Spray Angle (Degree): <strong className={styles.variantActiveVal}>{selectedDegree}</strong>
                      </span>
                      <div className={styles.variantPills}>
                        {product.degrees.map((deg) => {
                          const vImg = findVariantImage("degree", deg);
                          const vObj = product.variants?.find((v) => (v.name && v.name.toLowerCase() === deg.toLowerCase()) || (v.degree && v.degree.toLowerCase() === deg.toLowerCase()));
                          return (
                            <button
                              key={deg}
                              type="button"
                              onClick={() => handleSelectVariant("degree", deg)}
                              className={`${styles.variantPill} ${selectedDegree === deg ? styles.variantPillActive : ""}`}
                            >
                              {vImg && (
                                <span className={styles.variantThumbBox}>
                                  <Image src={vImg || "/images/products/cdw400.jpg"} alt={deg} fill sizes="24px" style={{ objectFit: "contain" }} />
                                </span>
                              )}
                              <span>{deg}</span>
                              {vObj?.price && vObj.price > 0 && vObj.price !== product.price && (
                                <span style={{ fontSize: "11px", opacity: 0.85, fontWeight: 700 }}>(₹{vObj.price})</span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Size Selector */}
                  {product.sizes && product.sizes.length > 0 && (
                    <div className={styles.variantGroup}>
                      <span className={styles.variantLabel}>
                        Size / Length: <strong className={styles.variantActiveVal}>{selectedSize}</strong>
                      </span>
                      <div className={styles.variantPills}>
                        {product.sizes.map((sz) => {
                          const vImg = findVariantImage("size", sz);
                          const vObj = product.variants?.find((v) => (v.name && v.name.toLowerCase() === sz.toLowerCase()) || (v.size && v.size.toLowerCase() === sz.toLowerCase()));
                          return (
                            <button
                              key={sz}
                              type="button"
                              onClick={() => handleSelectVariant("size", sz)}
                              className={`${styles.variantPill} ${selectedSize === sz ? styles.variantPillActive : ""}`}
                            >
                              {vImg && (
                                <span className={styles.variantThumbBox}>
                                  <Image src={vImg || "/images/products/cdw400.jpg"} alt={sz} fill sizes="24px" style={{ objectFit: "contain" }} />
                                </span>
                              )}
                              <span>{sz}</span>
                              {vObj?.price && vObj.price > 0 && vObj.price !== product.price && (
                                <span style={{ fontSize: "11px", opacity: 0.85, fontWeight: 700 }}>(₹{vObj.price})</span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Style Selector */}
                  {product.styles && product.styles.length > 0 && (
                    <div className={styles.variantGroup}>
                      <span className={styles.variantLabel}>
                        Style / Type: <strong className={styles.variantActiveVal}>{selectedStyle}</strong>
                      </span>
                      <div className={styles.variantPills}>
                        {product.styles.map((st) => {
                          const vImg = findVariantImage("style", st);
                          const vObj = product.variants?.find((v) => (v.name && v.name.toLowerCase() === st.toLowerCase()) || (v.style && v.style.toLowerCase() === st.toLowerCase()));
                          return (
                            <button
                              key={st}
                              type="button"
                              onClick={() => handleSelectVariant("style", st)}
                              className={`${styles.variantPill} ${selectedStyle === st ? styles.variantPillActive : ""}`}
                            >
                              {vImg && (
                                <span className={styles.variantThumbBox}>
                                  <Image src={vImg || "/images/products/cdw400.jpg"} alt={st} fill sizes="24px" style={{ objectFit: "contain" }} />
                                </span>
                              )}
                              <span>{st}</span>
                              {vObj?.price && vObj.price > 0 && vObj.price !== product.price && (
                                <span style={{ fontSize: "11px", opacity: 0.85, fontWeight: 700 }}>(₹{vObj.price})</span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* General / Custom Variants (if configured without explicit degree/size/style lists) */}
                  {product.variants &&
                    product.variants.filter((v) => v.type === "general" || (!product.degrees?.includes(v.name || "") && !product.sizes?.includes(v.name || "") && !product.styles?.includes(v.name || ""))).length > 0 && (
                      <div className={styles.variantGroup}>
                        <span className={styles.variantLabel}>
                          Choose Variation: <strong className={styles.variantActiveVal}>{selectedCustomVariant || product.variants[0]?.name}</strong>
                        </span>
                        <div className={styles.variantPills}>
                          {product.variants
                            .filter((v) => v.type === "general" || (!product.degrees?.includes(v.name || "") && !product.sizes?.includes(v.name || "") && !product.styles?.includes(v.name || "")))
                            .map((v, i) => (
                              <button
                                key={v.id || v.name || i}
                                type="button"
                                onClick={() => handleSelectVariant("general", v.name || "")}
                                className={`${styles.variantPill} ${selectedCustomVariant === v.name ? styles.variantPillActive : ""}`}
                              >
                                {v.imageUrl && (
                                  <span className={styles.variantThumbBox}>
                                    <Image src={v.imageUrl || "/images/products/cdw400.jpg"} alt={v.name || "Variant"} fill sizes="24px" style={{ objectFit: "contain" }} />
                                  </span>
                                )}
                                <span>{v.name}</span>
                                {v.price && <span style={{ fontSize: "11px", opacity: 0.85, fontWeight: 700 }}>(₹{v.price})</span>}
                              </button>
                            ))}
                        </div>
                      </div>
                    )}
                </div>
              )}

              {/* Quantity Picker */}
              {isInStock && (
                <div className={styles.quantityContainer}>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className={styles.qtyBtn}
                    aria-label="Decrease quantity"
                  >
                    -
                  </button>
                  <input
                    type="number"
                    inputMode="numeric"
                    min="1"
                    max={maxAllowedQty}
                    value={quantity}
                    onChange={(e) => {
                      const val = parseInt(e.target.value) || 1;
                      setQuantity(Math.min(maxAllowedQty, Math.max(1, val)));
                    }}
                    className={styles.qtyInput}
                    aria-label="Product quantity"
                  />
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(maxAllowedQty, q + 1))}
                    disabled={quantity >= maxAllowedQty}
                    className={styles.qtyBtn}
                    aria-label="Increase quantity"
                    title={quantity >= maxAllowedQty ? "Maximum available quantity reached" : "Increase quantity"}
                  >
                    +
                  </button>
                </div>
              )}

              {/* Visible Public Coupons (Admin-selected showOnProductPage: true) */}
              {visibleCoupons.length > 0 && (
                <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginBottom: "10px" }}>
                  {visibleCoupons.map((c) => {
                    const offerLabel =
                      c.discountType === "percentage"
                        ? `${c.discountValue}% OFF`
                        : `Flat ₹${Number(c.discountValue).toLocaleString("en-IN")} OFF`;
                    const isCopied = copiedCouponCode === c.code;
                    return (
                      <div
                        key={c.code}
                        style={{
                          background: "#f0fdf4",
                          border: "1.5px dashed #16a34a",
                          borderRadius: "10px",
                          padding: "10px 14px",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "flex-start",
                          gap: "12px",
                          flexWrap: "wrap",
                        }}
                      >
                        <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                          <span style={{ fontSize: "13px", fontWeight: 850, color: "#15803d" }}>
                            🎟️ {c.description && c.description.trim() ? c.description.trim() : offerLabel}{" "}
                            {c.minOrderAmount && c.minOrderAmount > 0 ? `(Min. ₹${c.minOrderAmount.toLocaleString("en-IN")})` : ""}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await navigator.clipboard.writeText(c.code);
                              setCopiedCouponCode(c.code);
                              setTimeout(() => setCopiedCouponCode(null), 2000);
                            } catch {
                              // Ignore
                            }
                          }}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "6px",
                            background: isCopied ? "#16a34a" : "#132c66",
                            color: isCopied ? "#ffffff" : "#ffd300",
                            border: "none",
                            borderRadius: "6px",
                            padding: "5px 10px",
                            fontSize: "11.5px",
                            fontWeight: 850,
                            cursor: "pointer",
                            letterSpacing: "0.5px",
                            whiteSpace: "nowrap",
                          }}
                          title="Copy coupon code"
                        >
                          <span>{isCopied ? "Copied!" : c.code}</span>
                          {isCopied ? (
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
                              <polyline points="20 6 9 17 4 12"></polyline>
                            </svg>
                          ) : (
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                              <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                            </svg>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Variation Product Switcher (only for productType === "variation") */}
              {product.productType === "variation" && product.variants && product.variants.length > 0 && (
                <div style={{ margin: "12px 0 14px", padding: "12px", background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "10px" }}>
                  <div style={{ fontSize: "12px", fontWeight: 800, color: "#132c66", marginBottom: "8px", textTransform: "uppercase", letterSpacing: "0.4px" }}>
                    {product.variationHeading || "Select Variation"}:{" "}
                    <span style={{ color: "#0284c7" }}>
                      {activeMatchedVariant?.name || activeMatchedVariant?.title || `#${selectedVariationIdx + 1}`}
                    </span>
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                    {product.variants.map((v, idx) => {
                      const isActive = idx === selectedVariationIdx;
                      return (
                        <button
                          key={v.id || v.sku || idx}
                          type="button"
                          onClick={() => {
                            setSelectedVariationIdx(idx);
                            if (v.imageUrl) {
                              setSelectedImage(v.imageUrl);
                            }
                            setQuantity(1);
                          }}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "8px",
                            padding: "6px 12px",
                            borderRadius: "8px",
                            border: isActive ? "2px solid #132c66" : "1.5px solid #cbd5e1",
                            background: isActive ? "#eff6ff" : "#ffffff",
                            color: isActive ? "#132c66" : "#334155",
                            fontSize: "12.5px",
                            fontWeight: 750,
                            cursor: "pointer",
                          }}
                        >
                          {v.imageUrl && (
                            <span style={{ width: "26px", height: "26px", position: "relative", display: "inline-block", flexShrink: 0 }}>
                              <Image src={v.imageUrl} alt={v.name || `Variation ${idx + 1}`} fill sizes="26px" style={{ objectFit: "contain" }} />
                            </span>
                          )}
                          <span>{v.name || v.title || `Variation ${idx + 1}`}</span>
                          {v.price && v.price > 0 && (
                            <span style={{ fontSize: "11px", color: "#0284c7", fontWeight: 800 }}>
                              ₹{Number(v.price).toLocaleString("en-IN")}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Partial COD Availability Callout */}
              {isInStock && activePrice > 0 && (() => {
                const totalForQty = activePrice * quantity;
                const advance30 = Math.max(1, Math.round(totalForQty * 0.3));
                const cod70 = Math.max(0, totalForQty - advance30);
                return (
                  <div
                    style={{
                      background: "#fefce8",
                      border: "1.5px solid #fde047",
                      borderRadius: "10px",
                      padding: "10px 14px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "10px",
                      flexWrap: "wrap",
                    }}
                  >
                    <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                      <span style={{ fontSize: "13px", fontWeight: 850, color: "#132c66" }}>
                        🚚 Partial COD Available (30% Advance)
                      </span>
                      <span style={{ fontSize: "12px", color: "#475569", fontWeight: 600 }}>
                        Pay <strong>₹{advance30.toLocaleString("en-IN")}</strong> online now &amp;{" "}
                        <strong>₹{cod70.toLocaleString("en-IN")}</strong> on delivery
                      </span>
                    </div>
                    <span
                      style={{
                        fontSize: "10.5px",
                        fontWeight: 850,
                        background: "#132c66",
                        color: "#ffd300",
                        padding: "4px 8px",
                        borderRadius: "6px",
                        whiteSpace: "nowrap",
                      }}
                    >
                      30% NOW • 70% COD
                    </span>
                  </div>
                );
              })()}

              {/* Action Buttons */}
              <div className={styles.actionsBlock}>
                {isInStock ? (
                  <>
                    <button 
                      onClick={() => {
                        const variantImg = activeMatchedVariant?.imageUrl || selectedImage || product.imageUrl;
                        addToCart(
                          {
                            id: product.id,
                            productId: product.id,
                            title: product.title,
                            price: activePrice,
                            imageUrl: variantImg,
                            stockQuantity: availableStock,
                            selectedVariant: currentVariant,
                          },
                          quantity
                        );
                        router.push("/cart");
                      }}
                      className={styles.buyNowBtn}
                    >
                      Buy Now
                    </button>
                    <button 
                      onClick={() => {
                        const variantImg = activeMatchedVariant?.imageUrl || selectedImage || product.imageUrl;
                        addToCart(
                          {
                            id: product.id,
                            productId: product.id,
                            title: product.title,
                            price: activePrice,
                            imageUrl: variantImg,
                            stockQuantity: availableStock,
                            selectedVariant: currentVariant,
                          },
                          quantity
                        );
                      }}
                      className={styles.addToCartBtn}
                    >
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <circle cx="9" cy="21" r="1"></circle>
                        <circle cx="20" cy="21" r="1"></circle>
                        <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
                      </svg>
                      <span>Add to Cart</span>
                    </button>
                  </>
                ) : (
                  <button 
                    disabled 
                    style={{
                      width: "100%",
                      padding: "14px 20px",
                      background: "#9ca3af",
                      color: "#ffffff",
                      border: "none",
                      borderRadius: "8px",
                      fontWeight: 700,
                      cursor: "not-allowed"
                    }}
                  >
                    Item Out of Stock
                  </button>
                )}
              </div>

              {/* Right-Side Product Accordions: Description, Specification, What's in the Box */}
              <div className={styles.accordionGroup}>
                {/* 1. Product Description */}
                <div className={styles.accordionItem}>
                  <button
                    type="button"
                    className={styles.accordionHeader}
                    onClick={() => setOpenAccordion(openAccordion === "description" ? null : "description")}
                    aria-expanded={openAccordion === "description"}
                  >
                    <span>Product Description</span>
                    <svg
                      className={`${styles.accordionChevron} ${openAccordion === "description" ? styles.accordionChevronOpen : ""}`}
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <polyline points="6 9 12 15 18 9"></polyline>
                    </svg>
                  </button>
                  {openAccordion === "description" && (
                    <div className={styles.accordionBody}>
                      {descItems.length > 0 ? (
                        <ul className={styles.infoList}>
                          {descItems.map((item, idx) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className={styles.accordionEmpty}>No description available.</p>
                      )}
                    </div>
                  )}
                </div>

                {/* 2. Specification */}
                <div className={styles.accordionItem}>
                  <button
                    type="button"
                    className={styles.accordionHeader}
                    onClick={() => setOpenAccordion(openAccordion === "specification" ? null : "specification")}
                    aria-expanded={openAccordion === "specification"}
                  >
                    <span>Specification</span>
                    <svg
                      className={`${styles.accordionChevron} ${openAccordion === "specification" ? styles.accordionChevronOpen : ""}`}
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <polyline points="6 9 12 15 18 9"></polyline>
                    </svg>
                  </button>
                  {openAccordion === "specification" && (
                    <div className={styles.accordionBody}>
                      {specItems.length > 0 ? (
                        <ul className={styles.infoList}>
                          {specItems.map((item, idx) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className={styles.accordionEmpty}>No specifications listed.</p>
                      )}
                    </div>
                  )}
                </div>

                {/* 3. What's in the Box */}
                <div className={styles.accordionItem}>
                  <button
                    type="button"
                    className={styles.accordionHeader}
                    onClick={() => setOpenAccordion(openAccordion === "box" ? null : "box")}
                    aria-expanded={openAccordion === "box"}
                  >
                    <span>What&apos;s in the Box</span>
                    <svg
                      className={`${styles.accordionChevron} ${openAccordion === "box" ? styles.accordionChevronOpen : ""}`}
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <polyline points="6 9 12 15 18 9"></polyline>
                    </svg>
                  </button>
                  {openAccordion === "box" && (
                    <div className={styles.accordionBody}>
                      {boxItems.length > 0 ? (
                        <ul className={styles.infoList}>
                          {boxItems.map((item, idx) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className={styles.accordionEmpty}>No package contents listed.</p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Section: Dedicated Customer Reviews */}
          <div className={styles.reviewsSection}>
            <div className={styles.sectionHeaderRow}>
              <div className={styles.titleTab}>
                <h2 className={styles.titleText}>CUSTOMER REVIEWS &amp; RATINGS</h2>
              </div>
              <div className={styles.headerLine}></div>
            </div>

            {/* Ratings Overview Card */}
            <div className={styles.reviewsSummaryCard}>
              <div className={styles.scoreCol}>
                <span className={styles.bigScore}>{displayRating}</span>
                <div className={styles.stars}>
                  {[1, 2, 3, 4, 5].map((s) => (
                    <svg key={s} width="18" height="18" viewBox="0 0 24 24" fill={s <= Math.round(Number(displayRating)) ? "#ffd300" : "#d1d5db"} stroke={s <= Math.round(Number(displayRating)) ? "#ffd300" : "#d1d5db"} strokeWidth="1">
                      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
                    </svg>
                  ))}
                </div>
                <span className={styles.totalReviewsCount}>Based on {totalReviewsCount} verified reviews</span>
              </div>

              {/* Dynamic Progress Bars */}
              <div className={styles.barsCol}>
                {[5, 4, 3, 2, 1].map((starNum) => {
                  const matchingCount = reviews.filter((r) => r.rating === starNum).length;
                  const pct = reviews.length > 0 ? Math.round((matchingCount / reviews.length) * 100) : (starNum === 5 ? 100 : 0);
                  return (
                    <div key={starNum} className={styles.barRow}>
                      <span className={styles.barLabel}>{starNum} Star</span>
                      <div className={styles.barTrack}>
                        <div className={styles.barFill} style={{ width: `${pct}%` }}></div>
                      </div>
                      <span className={styles.barPct}>{pct}%</span>
                    </div>
                  );
                })}
              </div>

              {/* Action Column */}
              <div className={styles.writeReviewCol}>
                <h4>Have you used this product?</h4>
                <p>Share your review to help other workshop owners and detailers make the right choice.</p>
                <button 
                  onClick={() => setIsReviewModalOpen(true)} 
                  className={styles.writeReviewBtn}
                >
                  Write a Product Review
                </button>
              </div>
            </div>

            {/* Reviews List Cards */}
            {reviews.length > 0 ? (
              <div className={styles.reviewsListGrid}>
                {reviews.map((rev) => (
                  <div key={rev._id} className={styles.reviewCard}>
                    <div className={styles.reviewCardHeader}>
                      <div className={styles.authorBadgeGroup}>
                        <div className={styles.reviewAvatar}>
                          {rev.userName.split(" ").map((n) => n[0]).join("").toUpperCase() || "U"}
                        </div>
                        <div>
                          <h4 className={styles.reviewerName}>{rev.userName}</h4>
                          <span className={styles.reviewerLocation}>Verified Customer</span>
                        </div>
                      </div>
                      <div className={styles.dateAndBadge}>
                        <span className={styles.verifiedBuyerTag}>
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                            <polyline points="20 6 9 17 4 12"></polyline>
                          </svg>
                          Verified Buyer
                        </span>
                        <span className={styles.reviewDate}>
                          {new Date(rev.createdAt).toLocaleDateString("en-IN", { month: "short", year: "numeric" })}
                        </span>
                      </div>
                    </div>

                    <div className={styles.reviewStarsRow}>
                      {[...Array(rev.rating)].map((_, i) => (
                        <svg key={i} width="14" height="14" viewBox="0 0 24 24" fill="#ffd300" stroke="#ffd300" strokeWidth="1">
                          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
                        </svg>
                      ))}
                    </div>

                    {rev.title && <h5 className={styles.reviewTitle}>{rev.title}</h5>}
                    <p className={styles.reviewComment}>&ldquo;{rev.comment}&rdquo;</p>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ textAlign: "center", padding: "36px 20px", background: "#ffffff", borderRadius: "12px", border: "1px dashed #cbd5e1", marginTop: "24px" }}>
                <p style={{ margin: 0, color: "#64748b", fontSize: "14px", fontWeight: 600 }}>
                  No customer reviews yet. Be the first to share your experience with this machine!
                </p>
                <button
                  onClick={() => setIsReviewModalOpen(true)}
                  style={{ marginTop: "12px", background: "#132c66", color: "#ffffff", border: "none", padding: "8px 18px", borderRadius: "6px", fontWeight: 700, cursor: "pointer", fontSize: "13px" }}
                >
                  Write the First Review
                </button>
              </div>
            )}
          </div>

          {/* Section: Based on your recent views */}
          {filteredRecent.length > 0 && (
            <div className={styles.recentSection}>
              <div className={styles.sectionHeaderRow}>
                <div className={styles.titleTab}>
                  <h2 className={styles.titleText}>BASED ON YOUR RECENT VIEWS</h2>
                </div>
                <div className={styles.headerLine}></div>

                {/* Navigation Arrows for Slider */}
                <div className={styles.navButtons}>
                  <button
                    className={styles.arrowBtn}
                    onClick={() => scrollRecentSlider("left")}
                    aria-label="Scroll left"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <polyline points="15 18 9 12 15 6"></polyline>
                    </svg>
                  </button>
                  <button
                    className={styles.arrowBtn}
                    onClick={() => scrollRecentSlider("right")}
                    aria-label="Scroll right"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <polyline points="9 18 15 12 9 6"></polyline>
                    </svg>
                  </button>
                </div>
              </div>

              {filteredRecent.length < 5 ? (
                <div className={styles.recentSliderContainer}>
                  <div className={styles.recentGrid} ref={recentSliderRef}>
                    {filteredRecent.map((prod) => (
                      <div key={prod.id} className={styles.recentCard}>
                        <Link href={`/product/${prod.id}`} style={{ textDecoration: "none", color: "inherit", display: "flex", flexDirection: "column", flexGrow: 1 }}>
                          <div className={styles.recentImgBox}>
                            <Image
                              src={optimizeProductCard(prod.imageUrl)}
                              alt={prod.title}
                              width={160}
                              height={120}
                              loading="lazy"
                              className={styles.recentImg}
                              style={{ objectFit: "contain" }}
                            />
                          </div>
                          <div className={styles.recentInfo}>
                            <h4 className={styles.recentTitle} title={prod.title}>{prod.title}</h4>
                            <div className={styles.starsRow}>
                              {[1, 2, 3, 4, 5].map((s) => (
                                <svg key={s} width="11" height="11" viewBox="0 0 24 24" fill="#ffd300" stroke="#ffd300" strokeWidth="1">
                                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
                                </svg>
                              ))}
                              <span>{prod.ratingCount || 0} Reviews</span>
                            </div>
                            <div style={{ marginTop: "4px", fontSize: "14px", fontWeight: 800, color: "#132c66" }}>
                              ₹{prod.price.toLocaleString("en-IN")}
                            </div>
                          </div>
                        </Link>
                        <div className={styles.cardActions}>
                          <button
                            onClick={() => addToCart({ id: prod.id, title: prod.title, price: prod.price, imageUrl: prod.imageUrl })}
                            className={styles.cardCartBtn}
                          >
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                              <circle cx="9" cy="21" r="1"></circle>
                              <circle cx="20" cy="21" r="1"></circle>
                              <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
                            </svg>
                            <span>Add To Cart</span>
                          </button>
                          <button
                            onClick={() => toggleWishlist({ id: prod.id, title: prod.title, price: prod.price, imageUrl: prod.imageUrl })}
                            className={`${styles.cardHeartBtn} ${isInWishlist(prod.id) ? styles.cardHeartActive : ""}`}
                            aria-label="Toggle Wishlist"
                          >
                            <svg width="12" height="12" viewBox="0 0 24 24" fill={isInWishlist(prod.id) ? "#ef4444" : "none"} stroke={isInWishlist(prod.id) ? "#ef4444" : "#132c66"} strokeWidth="2.5">
                              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                            </svg>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className={styles.recentMarqueeContainer} ref={recentSliderRef}>
                  <div className={styles.recentMarqueeTrack}>
                    {/* 4 Duplicated list copies for 100% gapless infinite loop */}
                    {[1, 2, 3, 4].map((copyIndex) => (
                      <div key={copyIndex} className={styles.recentRow} aria-hidden={copyIndex > 1 ? "true" : undefined}>
                        {filteredRecent.map((prod) => (
                          <div key={`${prod.id}-copy-${copyIndex}`} className={styles.recentCard}>
                            <Link href={`/product/${prod.id}`} style={{ textDecoration: "none", color: "inherit", display: "flex", flexDirection: "column", flexGrow: 1 }}>
                              <div className={styles.recentImgBox}>
                                <Image
                                  src={optimizeProductCard(prod.imageUrl)}
                                  alt={prod.title}
                                  width={160}
                                  height={120}
                                  loading="lazy"
                                  className={styles.recentImg}
                                  style={{ objectFit: "contain" }}
                                />
                              </div>
                              <div className={styles.recentInfo}>
                                <h4 className={styles.recentTitle} title={prod.title}>{prod.title}</h4>
                                <div className={styles.starsRow}>
                                  {[1, 2, 3, 4, 5].map((s) => (
                                    <svg key={s} width="11" height="11" viewBox="0 0 24 24" fill="#ffd300" stroke="#ffd300" strokeWidth="1">
                                      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
                                    </svg>
                                  ))}
                                  <span>{prod.ratingCount || 0} Reviews</span>
                                </div>
                                <div style={{ marginTop: "4px", fontSize: "14px", fontWeight: 800, color: "#132c66" }}>
                                  ₹{prod.price.toLocaleString("en-IN")}
                                </div>
                              </div>
                            </Link>
                            <div className={styles.cardActions}>
                              <button
                                onClick={() => addToCart({ id: prod.id, title: prod.title, price: prod.price, imageUrl: prod.imageUrl })}
                                className={styles.cardCartBtn}
                              >
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                                  <circle cx="9" cy="21" r="1"></circle>
                                  <circle cx="20" cy="21" r="1"></circle>
                                  <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
                                </svg>
                                <span>Add To Cart</span>
                              </button>
                              <button
                                onClick={() => toggleWishlist({ id: prod.id, title: prod.title, price: prod.price, imageUrl: prod.imageUrl })}
                                className={`${styles.cardHeartBtn} ${isInWishlist(prod.id) ? styles.cardHeartActive : ""}`}
                                aria-label="Toggle Wishlist"
                              >
                                <svg width="12" height="12" viewBox="0 0 24 24" fill={isInWishlist(prod.id) ? "#ef4444" : "none"} stroke={isInWishlist(prod.id) ? "#ef4444" : "#132c66"} strokeWidth="2.5">
                                  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                                </svg>
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      {/* Write a Product Review Modal */}
      {isReviewModalOpen && (
        <div className={styles.modalOverlay} onClick={() => !submittingReview && setIsReviewModalOpen(false)}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>Write a Review</h3>
              <button
                type="button"
                className={styles.modalCloseBtn}
                onClick={() => setIsReviewModalOpen(false)}
                aria-label="Close modal"
              >
                &times;
              </button>
            </div>

            {reviewSuccessMsg ? (
              <div style={{ padding: "20px 0", textAlign: "center" }}>
                <div style={{ fontSize: "36px", marginBottom: "10px" }}>✅</div>
                <h4 style={{ color: "#16a34a", fontSize: "16px", marginBottom: "8px", fontWeight: 800 }}>Review Submitted</h4>
                <p style={{ color: "#475569", fontSize: "13.5px" }}>{reviewSuccessMsg}</p>
              </div>
            ) : (
              <form onSubmit={handleReviewSubmit} className={styles.reviewForm}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Rating *</label>
                  <div className={styles.starRatingPicker}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        type="button"
                        key={star}
                        onClick={() => setReviewForm({ ...reviewForm, rating: star })}
                        className={styles.starPickBtn}
                      >
                        <svg
                          width="26"
                          height="26"
                          viewBox="0 0 24 24"
                          fill={star <= reviewForm.rating ? "#ffd300" : "#d1d5db"}
                          stroke={star <= reviewForm.rating ? "#ffd300" : "#d1d5db"}
                          strokeWidth="1"
                        >
                          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
                        </svg>
                      </button>
                    ))}
                    <span style={{ fontSize: "13px", fontWeight: 700, color: "#132c66", marginLeft: "6px" }}>
                      {reviewForm.rating} of 5 Stars
                    </span>
                  </div>
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Your Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Rahul Sharma"
                    value={reviewForm.userName}
                    onChange={(e) => setReviewForm({ ...reviewForm, userName: e.target.value })}
                    className={styles.formInput}
                  />
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Your Email (Optional)</label>
                  <input
                    type="email"
                    placeholder="e.g. rahul@example.com"
                    value={reviewForm.userEmail}
                    onChange={(e) => setReviewForm({ ...reviewForm, userEmail: e.target.value })}
                    className={styles.formInput}
                  />
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Review Headline / Title</label>
                  <input
                    type="text"
                    placeholder="e.g. Excellent pressure washer for workshop!"
                    value={reviewForm.title}
                    onChange={(e) => setReviewForm({ ...reviewForm, title: e.target.value })}
                    className={styles.formInput}
                  />
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Detailed Review *</label>
                  <textarea
                    required
                    rows={4}
                    placeholder="Share your detailed experience with the performance, build quality, fittings and usage..."
                    value={reviewForm.comment}
                    onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                    className={styles.formTextarea}
                  />
                </div>

                <button
                  type="submit"
                  disabled={submittingReview}
                  className={styles.formSubmitBtn}
                >
                  {submittingReview ? "Submitting..." : "Submit Review"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Product Image Zoom Lightbox Modal */}
      {isLightboxOpen && product && (
        <div 
          className={styles.lightboxBackdrop}
          onClick={() => setIsLightboxOpen(false)}
        >
          <div 
            className={styles.lightboxContent}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setIsLightboxOpen(false)}
              className={styles.lightboxCloseBtn}
              aria-label="Close image zoom"
              title="Close (Esc)"
            >
              &times;
            </button>

            {gallery.length > 1 && (
              <>
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    handlePrevImage();
                  }} 
                  className={styles.lightboxNavBtnLeft}
                  aria-label="Previous image"
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="15 18 9 12 15 6"></polyline>
                  </svg>
                </button>

                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    handleNextImage();
                  }} 
                  className={styles.lightboxNavBtnRight}
                  aria-label="Next image"
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="9 18 15 12 9 6"></polyline>
                  </svg>
                </button>
              </>
            )}

            <div className={styles.lightboxImageWrapper}>
              <Image
                src={selectedImage || product.imageUrl}
                alt={product.title}
                width={800}
                height={800}
                priority
                style={{ width: "100%", height: "100%", objectFit: "contain" }}
              />
            </div>

            <div className={styles.lightboxHint}>
              <span>{product.title} {gallery.length > 1 && `(${gallery.indexOf(selectedImage || product.imageUrl) + 1} of ${gallery.length})`}</span>
            </div>
          </div>
        </div>
      )}

      <NewFooter />
    </>
  );
}
