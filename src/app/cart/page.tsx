"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSession } from "next-auth/react";
import NewHomeHeader from "@/components/home-new/NewHomeHeader";
import NewFooter from "@/components/home-new/NewFooter";
import { useApp } from "@/context/AppContext";
import { optimizeGalleryThumbnail } from "@/lib/imageOptimization";
import styles from "./CartPage.module.css";

interface RazorpayResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface RazorpayError {
  error: {
    code: string;
    description: string;
    source: string;
    step: string;
    reason: string;
  };
}

const INDIAN_STATES = [
  "Andaman and Nicobar Islands",
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chandigarh",
  "Chhattisgarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jammu and Kashmir",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Ladakh",
  "Lakshadweep",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Puducherry",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
];

interface OrderSuccessDetails {
  orderNumber: string;
  grandTotal: number;
  isPartialCod?: boolean;
  advancePaid?: number;
  codAmount?: number;
  itemsCount: number;
  shiprocketStatus?: string;
  shiprocketTrackingUrl?: string;
}

export default function CartPage() {
  const { data: session } = useSession();
  const { cart, removeFromCart, updateCartQuantity, clearCart } = useApp();

  const [isProcessing, setIsProcessing] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [orderSuccess, setOrderSuccess] = useState<OrderSuccessDetails | null>(null);
  const [paymentMode, setPaymentMode] = useState<"prepaid" | "partial_cod">("prepaid");
  const cartVisitTrackedRef = React.useRef(false);

  // Coupon State
  const [couponInput, setCouponInput] = useState("");
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [couponSuccess, setCouponSuccess] = useState<string | null>(null);
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discount: number;
    discountType: "percentage" | "flat";
    discountValue: number;
    appliesToAll?: boolean;
    matchingProductIds?: string[];
    matchingProductId?: string;
    matchingProductTitle: string;
  } | null>(null);

  // Delivery & Shipping Address State (kept empty by default)
  const [shippingAddress, setShippingAddress] = useState({
    name: "",
    email: "",
    phone: "",
    street: "",
    city: "",
    state: "",
    pincode: "",
  });

  // Auto-fill coupon if provided in query URL (e.g. from Product page)
  useEffect(() => {
    if (typeof window !== "undefined") {
      const urlParams = new URLSearchParams(window.location.search);
      const urlCoupon = urlParams.get("coupon");
      if (urlCoupon && !appliedCoupon) {
        setCouponInput(urlCoupon.trim().toUpperCase());
      }
    }
  }, [appliedCoupon]);

  // Recalculate or invalidate applied coupon when cart items change
  useEffect(() => {
    if (!appliedCoupon) return;

    let matchingItems = cart;
    if (!appliedCoupon.appliesToAll) {
      const validIds = new Set(
        (appliedCoupon.matchingProductIds || [appliedCoupon.matchingProductId || ""])
          .filter(Boolean)
          .map((id) => id.toLowerCase())
      );
      matchingItems = cart.filter((item) =>
        validIds.has((item.productId || item.id).toLowerCase())
      );
    }

    if (matchingItems.length === 0) {
      setAppliedCoupon(null);
      setCouponSuccess(null);
      setCouponError(
        `Coupon "${appliedCoupon.code}" was removed because eligible product(s) are no longer in the cart.`
      );
      return;
    }

    // Recalculate discount based on matching items
    const matchingSubtotal = matchingItems.reduce(
      (acc, item) => acc + item.price * item.quantity,
      0
    );

    let newDiscount = 0;
    if (appliedCoupon.discountType === "percentage") {
      newDiscount = Math.round(matchingSubtotal * (appliedCoupon.discountValue / 100));
    } else {
      newDiscount = Math.min(appliedCoupon.discountValue, matchingSubtotal);
    }
    newDiscount = Math.max(0, Math.min(newDiscount, matchingSubtotal));

    if (newDiscount !== appliedCoupon.discount) {
      setAppliedCoupon((prev) => (prev ? { ...prev, discount: newDiscount } : null));
    }
  }, [cart, appliedCoupon]);

  const handleApplyCoupon = async () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) {
      setCouponError("Please enter a coupon code.");
      return;
    }
    if (cart.length === 0) {
      setCouponError("Your cart is empty.");
      return;
    }

    setCouponLoading(true);
    setCouponError(null);
    setCouponSuccess(null);

    try {
      const res = await fetch("/api/coupon/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          couponCode: code,
          items: cart.map((item) => ({
            id: item.productId || item.id,
            quantity: item.quantity,
            price: item.price,
            title: item.title,
          })),
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        const eligibleIds = data.appliedProductId === "ALL"
          ? []
          : String(data.appliedProductId || "").split(",").map((s: string) => s.trim().toLowerCase());

        setAppliedCoupon({
          code: data.couponCode,
          discount: data.discountAmount,
          discountType: data.discountType,
          discountValue: data.discountValue,
          appliesToAll: Boolean(data.appliesToAll),
          matchingProductIds: eligibleIds,
          matchingProductId: data.appliedProductId,
          matchingProductTitle: data.appliedProductTitle,
        });
        setCouponSuccess(data.message || `Coupon "${data.couponCode}" applied successfully!`);
        setCouponInput("");
      } else {
        setCouponError(data.error || "Invalid or inactive coupon code.");
      }
    } catch {
      setCouponError("Network error while validating coupon. Please try again.");
    } finally {
      setCouponLoading(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponSuccess(null);
    setCouponError(null);
  };

  const subtotal = cart.reduce((acc, item) => acc + item.price * item.quantity, 0);
  const discountAmount = appliedCoupon ? appliedCoupon.discount : 0;
  const gst = 0; // Tax is already included in all product prices
  const grandTotal = Math.max(0, subtotal - discountAmount);
  const advanceAmount = paymentMode === "partial_cod" ? Math.max(1, Math.round(grandTotal * 0.3)) : grandTotal;
  const codBalance = paymentMode === "partial_cod" ? Math.max(0, grandTotal - advanceAmount) : 0;

  const getVisitorId = () => {
    if (typeof window === "undefined") return "anonymous";
    let vid = localStorage.getItem("skillstore_visitor_id");
    if (!vid) {
      vid = `vis_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      localStorage.setItem("skillstore_visitor_id", vid);
    }
    return vid;
  };

  useEffect(() => {
    if (cart.length > 0 && !cartVisitTrackedRef.current) {
      cartVisitTrackedRef.current = true;
      fetch("/api/analytics/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventType: "cart_visit",
          visitorId: getVisitorId(),
          items: cart.map((c) => ({
            productId: c.productId || c.id,
            title: c.title,
            price: c.price,
            quantity: c.quantity,
          })),
          cartTotal: grandTotal,
        }),
      }).catch(() => {});
    }
  }, [cart, grandTotal]);

  // Load Razorpay Standard Checkout SDK
  const loadRazorpayScript = () => {
    return new Promise<boolean>((resolve) => {
      if (typeof window === "undefined") return resolve(false);

      const win = window as unknown as { Razorpay?: unknown };
      if (win.Razorpay) return resolve(true);

      const existingScript = document.getElementById("razorpay-checkout-sdk");
      if (existingScript) {
        return resolve(true);
      }

      const script = document.createElement("script");
      script.id = "razorpay-checkout-sdk";
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.async = true;
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handleCheckout = async () => {
    if (cart.length === 0) return;

    // Track Checkout button click with any entered customer details (non-blocking)
    fetch("/api/analytics/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        eventType: "checkout_click",
        visitorId: getVisitorId(),
        userName: shippingAddress.name.trim(),
        userEmail: shippingAddress.email.trim(),
        userPhone: shippingAddress.phone.trim(),
        city: shippingAddress.city.trim(),
        state: shippingAddress.state.trim(),
        paymentMode,
        items: cart.map((c) => ({
          productId: c.productId || c.id,
          title: c.title,
          price: c.price,
          quantity: c.quantity,
        })),
        cartTotal: grandTotal,
      }),
    }).catch(() => {});
    setCheckoutError(null);

    // Mandatory Delivery Details Validation
    if (!shippingAddress.name.trim()) {
      setCheckoutError("Please enter recipient's Full Name.");
      return;
    }
    const cleanPhone = shippingAddress.phone.replace(/\D/g, "");
    if (!cleanPhone || cleanPhone.length < 10) {
      setCheckoutError("Please enter a valid 10-digit mobile Phone Number.");
      return;
    }
    const cleanEmail = (shippingAddress.email.trim() || session?.user?.email || "").toLowerCase();
    if (!cleanEmail || !/^\S+@\S+\.\S+$/.test(cleanEmail)) {
      setCheckoutError("Please enter a valid Email Address for order confirmation & tracking.");
      return;
    }
    if (!shippingAddress.street.trim()) {
      setCheckoutError("Please enter Delivery Street Address (House / Flat / Area).");
      return;
    }
    if (!shippingAddress.city.trim()) {
      setCheckoutError("Please enter City / Town.");
      return;
    }
    if (!shippingAddress.state.trim()) {
      setCheckoutError("Please enter State.");
      return;
    }
    const cleanPincode = shippingAddress.pincode.replace(/\D/g, "");
    if (!cleanPincode || cleanPincode.length < 6) {
      setCheckoutError("Please enter a valid 6-digit Pincode.");
      return;
    }

    setIsProcessing(true);

    try {
      // 1. Ensure Razorpay SDK is loaded
      const isLoaded = await loadRazorpayScript();
      if (!isLoaded) {
        throw new Error(
          "Failed to load Razorpay payment gateway. Please check your internet connection and try again."
        );
      }

      // 2. Request Server-side Order Creation with price recalculation
      const orderPayload = {
        items: cart.map((item) => ({
          id: item.productId || item.id,
          quantity: item.quantity,
          title: item.title,
          price: item.price,
          selectedVariant: item.selectedVariant,
        })),
        couponCode: appliedCoupon?.code || undefined,
        paymentMode,
        customerDetails: {
          name: shippingAddress.name.trim() || session?.user?.name || "",
          email: cleanEmail,
          phone: shippingAddress.phone.trim() || "",
        },
        shippingAddress: {
          name: shippingAddress.name.trim(),
          email: cleanEmail,
          phone: shippingAddress.phone.trim(),
          street: shippingAddress.street.trim(),
          city: shippingAddress.city.trim(),
          state: shippingAddress.state.trim(),
          pincode: shippingAddress.pincode.trim(),
        },
      };

      const res = await fetch("/api/razorpay/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(orderPayload),
      });

      const orderData = await res.json();

      if (!res.ok || !orderData.success) {
        throw new Error(orderData.error || "Failed to initialize payment order.");
      }

      const win = window as unknown as {
        Razorpay: new (options: Record<string, unknown>) => {
          open: () => void;
          on: (event: string, callback: (response: RazorpayError) => void) => void;
        };
      };

      // 3. Configure Razorpay Standard Checkout
      const options = {
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency || "INR",
        name: "Skill Store",
        description:
          paymentMode === "partial_cod"
            ? `30% Partial COD Advance (${cart.length} items)`
            : `Machinery & Power Tools (${cart.length} items)`,
        image: "/images/logos/Skill Store Logo.png",
        order_id: orderData.orderId,
        handler: async function (response: RazorpayResponse) {
          try {
            setIsProcessing(true);
            setCheckoutError(null);

            // 4. Server-side payment signature verification & Shiprocket order creation
            const verifyRes = await fetch("/api/razorpay/verify-payment", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                couponCode: appliedCoupon?.code || undefined,
                paymentMode,
                items: cart.map((item) => ({
                  id: item.id,
                  quantity: item.quantity,
                })),
                receipt: orderData.receipt,
                customerDetails: {
                  name: shippingAddress.name.trim() || session?.user?.name || orderData.customer?.name || "",
                  email: shippingAddress.email.trim() || orderData.customer?.email || session?.user?.email || "",
                  phone: shippingAddress.phone.trim() || orderData.customer?.phone || "",
                },
                shippingAddress,
              }),
            });

            const verifyData = await verifyRes.json();

            if (verifyRes.ok && verifyData.success) {
              const completedCount = cart.length;
              clearCart();
              setOrderSuccess({
                orderNumber: verifyData.orderNumber,
                grandTotal: verifyData.grandTotal,
                isPartialCod: verifyData.isPartialCod,
                advancePaid: verifyData.advancePaid,
                codAmount: verifyData.codAmount,
                itemsCount: completedCount,
                shiprocketStatus: verifyData.shiprocketStatus,
                shiprocketTrackingUrl: verifyData.shiprocketTrackingUrl,
              });
            } else {
              setCheckoutError(
                verifyData.error ||
                  "Payment signature verification failed. Please contact support."
              );
            }
          } catch (err: unknown) {
            console.error("Verification error:", err);
            setCheckoutError(
              err instanceof Error ? err.message : "Error verifying payment signature."
            );
          } finally {
            setIsProcessing(false);
          }
        },
        prefill: {
          name: shippingAddress.name || session?.user?.name || orderData.customer?.name || "",
          email: session?.user?.email || orderData.customer?.email || "",
          contact: shippingAddress.phone || orderData.customer?.phone || "",
        },
        theme: {
          color: "#132c66",
        },
        modal: {
          ondismiss: function () {
            setIsProcessing(false);
          },
        },
      };

      const razorpayInstance = new win.Razorpay(options);

      razorpayInstance.on("payment.failed", function (response: RazorpayError) {
        console.error("Razorpay payment failed:", response);
        setCheckoutError(
          response.error?.description ||
            "Payment failed or declined by bank. Please try again."
        );
        setIsProcessing(false);
      });

      razorpayInstance.open();
    } catch (err: unknown) {
      console.error("Checkout initiation error:", err);
      setCheckoutError(
        err instanceof Error ? err.message : "Could not start checkout process."
      );
      setIsProcessing(false);
    }
  };

  return (
    <>
      <NewHomeHeader />

      <main className={styles.main}>
        {/* Sky Blue Breadcrumb Strip */}
        <div className={styles.breadcrumbBar}>
          <div className="container">
            <div className={styles.breadcrumbContent}>
              <Link href="/">HOME</Link>
              <span className={styles.separator}>/</span>
              <span>SHOPPING CART</span>
            </div>
          </div>
        </div>

        <div className="container">
          <div className={styles.titleContainer}>
            <h1 className={styles.title}>SHOPPING CART</h1>
            <div className={styles.titleUnderline}></div>
          </div>

          {/* Payment Success View */}
          {orderSuccess ? (
            <div className={styles.successState}>
              <div className={styles.successIconContainer}>
                <svg width="60" height="60" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                  <polyline points="22 4 12 14.01 9 11.01"></polyline>
                </svg>
              </div>
              <span className={styles.testBadge}>Payment &amp; Logistics Verified</span>
              <h2 className={styles.successHeading}>Order Placed Successfully!</h2>
              <p className={styles.successText}>
                Thank you for choosing Skill Store. Your payment has been securely confirmed, and your order is recorded in Shiprocket logistics for fulfillment.
              </p>

              <div className={styles.successReceiptCard}>
                <div className={styles.receiptRow}>
                  <span>Order Reference:</span>
                  <strong>{orderSuccess.orderNumber}</strong>
                </div>
                <div className={styles.receiptRow}>
                  <span>Order Total:</span>
                  <strong className={styles.receiptAmount}>
                    Rs. {orderSuccess.grandTotal.toLocaleString("en-IN")}.00
                  </strong>
                </div>
                {orderSuccess.isPartialCod ? (
                  <>
                    <div className={styles.receiptRow}>
                      <span>30% Advance Paid Online:</span>
                      <strong style={{ color: "#16a34a" }}>
                        Rs. {(orderSuccess.advancePaid || 0).toLocaleString("en-IN")}.00
                      </strong>
                    </div>
                    <div className={styles.receiptRow}>
                      <span>70% Balance (Pay on Delivery):</span>
                      <strong style={{ color: "#b45309" }}>
                        Rs. {(orderSuccess.codAmount || 0).toLocaleString("en-IN")}.00
                      </strong>
                    </div>
                    <div className={styles.receiptRow}>
                      <span>Payment Method:</span>
                      <span>Partial COD (30% Prepaid + 70% COD)</span>
                    </div>
                  </>
                ) : (
                  <div className={styles.receiptRow}>
                    <span>Payment Gateway:</span>
                    <span>Razorpay Standard Checkout (100% Paid)</span>
                  </div>
                )}
                <div className={styles.receiptRow}>
                  <span>Logistics Partner:</span>
                  <span className={styles.logisticsBadge}>Shiprocket Logistics</span>
                </div>
                <div className={styles.receiptRow}>
                  <span>Status:</span>
                  <span className={styles.paidStatusBadge}>PAID &amp; CONFIRMED</span>
                </div>
              </div>

              <div className={styles.successActions}>
                <Link href="/account" className={styles.viewOrdersBtn}>
                  VIEW IN MY ACCOUNT
                </Link>
                {orderSuccess.shiprocketTrackingUrl && (
                  <a
                    href={orderSuccess.shiprocketTrackingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.trackShipmentBtn}
                  >
                    TRACK SHIPMENT
                  </a>
                )}
                <Link href="/categories" className={styles.continueShoppingBtn}>
                  CONTINUE SHOPPING
                </Link>
              </div>
            </div>
          ) : cart.length === 0 ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyIconContainer}>
                <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#cbd5e1" strokeWidth="1.5">
                  <circle cx="9" cy="21" r="1"></circle>
                  <circle cx="20" cy="21" r="1"></circle>
                  <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
                </svg>
              </div>
              <h2 className={styles.emptyHeading}>Your Cart is Empty</h2>
              <p className={styles.emptyText}>Add some premium tools and power accessories to get started!</p>
              <Link href="/" className={styles.continueShoppingBtn}>
                CONTINUE SHOPPING
              </Link>
            </div>
          ) : (
            <div className={styles.cartGrid}>
              {/* Left Column: Cart Items List & Delivery Details */}
              <div className={styles.itemsColumn}>
                {checkoutError && (
                  <div className={styles.errorAlertBox}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10"></circle>
                      <line x1="12" y1="8" x2="12" y2="12"></line>
                      <line x1="12" y1="16" x2="12.01" y2="16"></line>
                    </svg>
                    <span>{checkoutError}</span>
                  </div>
                )}

                {cart.map((item) => (
                  <div key={item.id} className={styles.cartItemCard}>
                    <div className={styles.itemImageContainer}>
                      <Image 
                        src={optimizeGalleryThumbnail(item.imageUrl)} 
                        alt={item.title} 
                        width={100} 
                        height={100} 
                        loading="lazy"
                        className={styles.itemImage}
                      />
                    </div>

                    <div className={styles.itemDetails}>
                      <Link href={`/product/${item.productId || item.id}`} className={styles.itemTitleLink}>
                        <h3 className={styles.itemTitle}>{item.title}</h3>
                      </Link>

                      {item.selectedVariant && (item.selectedVariant.name || item.selectedVariant.degree || item.selectedVariant.size || item.selectedVariant.style) && (
                        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", margin: "4px 0 6px 0" }}>
                          {item.selectedVariant.name && (
                            <span style={{ fontSize: "11px", fontWeight: "750", background: "#e0f2fe", color: "#0369a1", padding: "2px 8px", borderRadius: "4px", border: "1px solid #bae6fd" }}>
                              Variant: {item.selectedVariant.name}
                            </span>
                          )}
                          {item.selectedVariant.degree && (!item.selectedVariant.name || !item.selectedVariant.name.toLowerCase().includes(item.selectedVariant.degree.toLowerCase())) && (
                            <span style={{ fontSize: "11px", fontWeight: "700", background: "#f1f5f9", color: "#334155", padding: "2px 8px", borderRadius: "4px" }}>
                              Degree: {item.selectedVariant.degree}
                            </span>
                          )}
                          {item.selectedVariant.size && (!item.selectedVariant.name || !item.selectedVariant.name.toLowerCase().includes(item.selectedVariant.size.toLowerCase())) && (
                            <span style={{ fontSize: "11px", fontWeight: "700", background: "#f1f5f9", color: "#334155", padding: "2px 8px", borderRadius: "4px" }}>
                              Size: {item.selectedVariant.size}
                            </span>
                          )}
                          {item.selectedVariant.style && (!item.selectedVariant.name || !item.selectedVariant.name.toLowerCase().includes(item.selectedVariant.style.toLowerCase())) && (
                            <span style={{ fontSize: "11px", fontWeight: "700", background: "#f1f5f9", color: "#334155", padding: "2px 8px", borderRadius: "4px" }}>
                              Style: {item.selectedVariant.style}
                            </span>
                          )}
                        </div>
                      )}

                      <div style={{ display: "flex", alignItems: "center", gap: "8px", marginTop: "4px" }}>
                        <span className={styles.itemPrice}>Rs. {item.price.toLocaleString("en-IN")}.00</span>
                        {typeof item.stockQuantity === "number" && (
                          <span style={{
                            fontSize: "11px",
                            fontWeight: 700,
                            color: item.stockQuantity <= 5 ? "#b45309" : "#166534",
                            background: item.stockQuantity <= 5 ? "#fef3c7" : "#f0fdf4",
                            border: `1px solid ${item.stockQuantity <= 5 ? "#fde68a" : "#bbf7d0"}`,
                            padding: "1px 6px",
                            borderRadius: "4px"
                          }}>
                            {item.stockQuantity <= 5 ? `⚡ ${item.stockQuantity} left` : `📦 ${item.stockQuantity} in stock`}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Quantity selectors */}
                    <div className={styles.quantityContainer}>
                      <button 
                        onClick={() => updateCartQuantity(item.id, Math.max(1, item.quantity - 1))}
                        className={styles.qtyBtn}
                        aria-label="Decrease quantity"
                      >
                        -
                      </button>
                      <input 
                        type="text" 
                        value={item.quantity} 
                        readOnly 
                        className={styles.qtyInput}
                        aria-label="Product quantity"
                      />
                      <button 
                        onClick={() => {
                          const maxStock = typeof item.stockQuantity === "number" ? item.stockQuantity : 99;
                          if (item.quantity < maxStock) {
                            updateCartQuantity(item.id, item.quantity + 1);
                          }
                        }}
                        disabled={typeof item.stockQuantity === "number" && item.quantity >= item.stockQuantity}
                        className={styles.qtyBtn}
                        aria-label="Increase quantity"
                        title={typeof item.stockQuantity === "number" && item.quantity >= item.stockQuantity ? "Maximum available stock limit reached" : "Increase quantity"}
                        style={typeof item.stockQuantity === "number" && item.quantity >= item.stockQuantity ? { opacity: 0.5, cursor: "not-allowed" } : undefined}
                      >
                        +
                      </button>
                    </div>

                    {/* Subtotal & Actions */}
                    <div className={styles.itemSubtotalContainer}>
                      <span className={styles.itemSubtotal}>
                        Rs. {(item.price * item.quantity).toLocaleString("en-IN")}.00
                      </span>
                      <button 
                        onClick={() => removeFromCart(item.id)}
                        className={styles.removeBtn}
                        aria-label="Remove item"
                      >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="3 6 5 6 21 6"></polyline>
                          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                          <line x1="10" y1="11" x2="10" y2="17"></line>
                          <line x1="14" y1="11" x2="14" y2="17"></line>
                        </svg>
                      </button>
                    </div>
                  </div>
                ))}

                {/* Delivery & Shipping Address Form Card */}
                <div className={styles.addressCard}>
                  <div className={styles.addressHeader}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#132c66" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                      <circle cx="12" cy="10" r="3"></circle>
                    </svg>
                    <div>
                      <h3 style={{ margin: 0 }}>Delivery &amp; Shipping Details</h3>
                      <span style={{ fontSize: "11.5px", color: "#e11d48", fontWeight: "600" }}>
                        * All fields below are mandatory for order delivery
                      </span>
                    </div>
                  </div>

                  <div className={styles.addressGrid}>
                    <div className={styles.formGroup}>
                      <label>Recipient Name <span style={{ color: "#e11d48" }}>*</span></label>
                      <input
                        type="text"
                        value={shippingAddress.name}
                        onChange={(e) => setShippingAddress({ ...shippingAddress, name: e.target.value })}
                        required
                      />
                    </div>
                    <div className={styles.formGroup}>
                      <label>Phone Number <span style={{ color: "#e11d48" }}>*</span></label>
                      <input
                        type="tel"
                        value={shippingAddress.phone}
                        onChange={(e) => setShippingAddress({ ...shippingAddress, phone: e.target.value })}
                        required
                      />
                    </div>
                    <div className={`${styles.formGroup} ${styles.fullWidthGroup}`}>
                      <label>Email Address <span style={{ color: "#e11d48" }}>*</span></label>
                      <input
                        type="email"
                        value={shippingAddress.email}
                        onChange={(e) => setShippingAddress({ ...shippingAddress, email: e.target.value })}
                        required
                      />
                    </div>
                    <div className={`${styles.formGroup} ${styles.fullWidthGroup}`}>
                      <label>Delivery Street Address <span style={{ color: "#e11d48" }}>*</span></label>
                      <input
                        type="text"
                        value={shippingAddress.street}
                        onChange={(e) => setShippingAddress({ ...shippingAddress, street: e.target.value })}
                        required
                      />
                    </div>
                    <div className={styles.formGroup}>
                      <label>City / Town <span style={{ color: "#e11d48" }}>*</span></label>
                      <input
                        type="text"
                        value={shippingAddress.city}
                        onChange={(e) => setShippingAddress({ ...shippingAddress, city: e.target.value })}
                        required
                      />
                    </div>
                    <div className={styles.formGroup}>
                      <label>State <span style={{ color: "#e11d48" }}>*</span></label>
                      <select
                        value={shippingAddress.state}
                        onChange={(e) => setShippingAddress({ ...shippingAddress, state: e.target.value })}
                        required
                      >
                        <option value="">Select State</option>
                        {INDIAN_STATES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className={styles.formGroup}>
                      <label>Pincode <span style={{ color: "#e11d48" }}>*</span></label>
                      <input
                        type="text"
                        maxLength={6}
                        value={shippingAddress.pincode}
                        onChange={(e) => setShippingAddress({ ...shippingAddress, pincode: e.target.value })}
                        required
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Checkout Summary */}
              <div className={styles.summaryColumn}>
                <div className={styles.summaryCard}>
                  <h2 className={styles.summaryHeading}>ORDER SUMMARY</h2>
                  
                  <div className={styles.summaryRow}>
                    <span>Items Subtotal</span>
                    <span>Rs. {subtotal.toLocaleString("en-IN")}.00</span>
                  </div>

                  {appliedCoupon && appliedCoupon.discount > 0 && (
                    <div className={styles.summaryRow} style={{ color: "#16a34a" }}>
                      <span>Coupon Discount ({appliedCoupon.code})</span>
                      <span style={{ fontWeight: "700" }}>- Rs. {appliedCoupon.discount.toLocaleString("en-IN")}.00</span>
                    </div>
                  )}

                  <div className={styles.summaryRow}>
                    <span>Taxes &amp; GST</span>
                    <span style={{ color: "#16a34a", fontWeight: "700" }}>Included (₹0.00 extra)</span>
                  </div>

                  <div className={styles.summaryRow}>
                    <span>Express Shipping</span>
                    <span className={styles.freeShipping}>FREE</span>
                  </div>

                  {/* Coupon Code Section */}
                  <div className={styles.couponBox}>
                    <div className={styles.couponTitle}>
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"></path>
                        <line x1="7" y1="7" x2="7.01" y2="7"></line>
                      </svg>
                      <span>HAVE A COUPON CODE?</span>
                    </div>

                    {appliedCoupon ? (
                      <div className={styles.appliedCouponTag}>
                        <div className={styles.appliedCouponInfo}>
                          <div className={styles.appliedCouponCode}>
                            <span>🎟️ {appliedCoupon.code}</span>
                            <span>(-₹{appliedCoupon.discount.toLocaleString("en-IN")})</span>
                          </div>
                          <div className={styles.appliedCouponDesc}>
                            Applied on {appliedCoupon.matchingProductTitle}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={handleRemoveCoupon}
                          className={styles.removeCouponBtn}
                          title="Remove Coupon"
                        >
                          ✕ Remove
                        </button>
                      </div>
                    ) : (
                      <div className={styles.couponInputRow}>
                        <input
                          type="text"
                          placeholder="ENTER COUPON CODE"
                          value={couponInput}
                          onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              handleApplyCoupon();
                            }
                          }}
                          className={styles.couponInput}
                        />
                        <button
                          type="button"
                          onClick={handleApplyCoupon}
                          disabled={couponLoading || !couponInput.trim()}
                          className={styles.couponApplyBtn}
                        >
                          {couponLoading ? "..." : "APPLY"}
                        </button>
                      </div>
                    )}

                    {couponSuccess && <div className={styles.couponSuccessMsg}>✓ {couponSuccess}</div>}
                    {couponError && <div className={styles.couponErrorMsg}>⚠️ {couponError}</div>}
                  </div>

                  <div className={styles.summaryDivider}></div>

                  <div className={`${styles.summaryRow} ${styles.grandTotalRow}`}>
                    <span>Grand Total</span>
                    <span>Rs. {grandTotal.toLocaleString("en-IN")}.00</span>
                  </div>

                  {/* Payment Mode Selector: 100% Prepaid vs 30% Partial COD */}
                  <div style={{ margin: "14px 0", display: "flex", flexDirection: "column", gap: "8px" }}>
                    <div style={{ fontSize: "12px", fontWeight: "800", color: "#132c66", letterSpacing: "0.4px", textTransform: "uppercase" }}>
                      Select Payment Option
                    </div>

                    <label
                      style={{
                        display: "flex",
                        alignItems: "flex-start",
                        gap: "10px",
                        padding: "10px 12px",
                        borderRadius: "8px",
                        border: paymentMode === "prepaid" ? "2px solid #132c66" : "1.5px solid #e2e8f0",
                        background: paymentMode === "prepaid" ? "#f0f9ff" : "#ffffff",
                        cursor: "pointer",
                      }}
                    >
                      <input
                        type="radio"
                        name="paymentMode"
                        checked={paymentMode === "prepaid"}
                        onChange={() => setPaymentMode("prepaid")}
                        style={{ marginTop: "3px", accentColor: "#132c66" }}
                      />
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: "13px", fontWeight: "800", color: "#0f172a" }}>
                          💳 Full Online Payment (100% Prepaid)
                        </div>
                        <div style={{ fontSize: "11.5px", color: "#475569", marginTop: "2px" }}>
                          Pay Rs. {grandTotal.toLocaleString("en-IN")}.00 now via UPI, Card or NetBanking
                        </div>
                      </div>
                    </label>

                    <label
                      style={{
                        display: "flex",
                        alignItems: "flex-start",
                        gap: "10px",
                        padding: "10px 12px",
                        borderRadius: "8px",
                        border: paymentMode === "partial_cod" ? "2px solid #132c66" : "1.5px solid #e2e8f0",
                        background: paymentMode === "partial_cod" ? "#fefce8" : "#ffffff",
                        cursor: "pointer",
                      }}
                    >
                      <input
                        type="radio"
                        name="paymentMode"
                        checked={paymentMode === "partial_cod"}
                        onChange={() => setPaymentMode("partial_cod")}
                        style={{ marginTop: "3px", accentColor: "#132c66" }}
                      />
                      <div style={{ flex: 1 }}>
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "6px", flexWrap: "wrap" }}>
                          <span style={{ fontSize: "13px", fontWeight: "800", color: "#0f172a" }}>
                            🚚 Partial COD (30% Advance)
                          </span>
                          <span style={{ fontSize: "10px", fontWeight: "800", background: "#132c66", color: "#ffd300", padding: "2px 6px", borderRadius: "4px" }}>
                            30% NOW • 70% COD
                          </span>
                        </div>
                        <div style={{ fontSize: "11.5px", color: "#475569", marginTop: "2px" }}>
                          Pay <strong>Rs. {advanceAmount.toLocaleString("en-IN")}</strong> online now &amp; <strong>Rs. {codBalance.toLocaleString("en-IN")}</strong> on delivery
                        </div>
                      </div>
                    </label>
                  </div>

                  {paymentMode === "partial_cod" && (
                    <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "10px 12px", marginBottom: "10px", display: "flex", flexDirection: "column", gap: "6px", fontSize: "12.5px" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontWeight: "750", color: "#16a34a" }}>
                        <span>Payable Online Now (30%):</span>
                        <span>Rs. {advanceAmount.toLocaleString("en-IN")}.00</span>
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", fontWeight: "750", color: "#b45309" }}>
                        <span>Cash on Delivery Balance (70%):</span>
                        <span>Rs. {codBalance.toLocaleString("en-IN")}.00</span>
                      </div>
                    </div>
                  )}

                  <div style={{ fontSize: "11px", color: "#166534", background: "#f0fdf4", padding: "6px 10px", borderRadius: "6px", border: "1px solid #bbf7d0", margin: "10px 0", textAlign: "center", fontWeight: "600", lineHeight: 1.4 }}>
                    ✓ All taxes (GST) and shipping charges are included in product price
                  </div>

                  {checkoutError && (
                    <div style={{ padding: "10px", background: "#fee2e2", color: "#b91c1c", borderRadius: "6px", fontSize: "12px", margin: "10px 0", fontWeight: "600" }}>
                      ⚠️ {checkoutError}
                    </div>
                  )}

                  <button 
                    onClick={handleCheckout}
                    disabled={isProcessing || cart.length === 0}
                    className={`${styles.checkoutBtn} ${isProcessing ? styles.checkoutBtnDisabled : ""}`}
                  >
                    {isProcessing ? (
                      <span className={styles.btnLoadingContent}>
                        <span className={styles.btnSpinner}></span>
                        PROCESSING PAYMENT...
                      </span>
                    ) : paymentMode === "partial_cod" ? (
                      `PAY 30% ADVANCE (RS. ${advanceAmount.toLocaleString("en-IN")})`
                    ) : (
                      "PROCEED TO CHECKOUT"
                    )}
                  </button>

                  <div className={styles.secureBadgeRow}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                      <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                    </svg>
                    <span>100% Secure Payment &amp; Shiprocket Dispatch</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      <NewFooter />
    </>
  );
}
