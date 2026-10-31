import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import { Product, Coupon } from "@/lib/schemas";

export const dynamic = "force-dynamic";
export const revalidate = 0;

interface CartItemInput {
  id: string;
  quantity?: number;
  price?: number;
  title?: string;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawCoupon = (body.couponCode || "").trim().toUpperCase();
    const items: CartItemInput[] = Array.isArray(body.items) ? body.items : [];

    if (!rawCoupon) {
      return NextResponse.json(
        { success: false, error: "Please enter a coupon code." },
        { status: 400 }
      );
    }

    if (items.length === 0) {
      return NextResponse.json(
        { success: false, error: "Your shopping cart is empty." },
        { status: 400 }
      );
    }

    await connectToDatabase();

    // 1. Check in modern Coupon collection first
    const couponDoc = await Coupon.findOne({
      code: { $regex: new RegExp(`^${rawCoupon.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") },
      isActive: { $ne: false },
    }).lean() as {
      id: string;
      code: string;
      discountType: "percentage" | "flat";
      discountValue: number;
      minOrderAmount?: number;
      appliesToAll?: boolean;
      productIds?: string[];
      isActive?: boolean;
    } | null;

    if (couponDoc && couponDoc.code) {
      const cartSubtotal = items.reduce(
        (acc, it) => acc + (Number(it.price) || 0) * Math.max(1, Number(it.quantity) || 1),
        0
      );

      // Check minimum order amount if configured
      if (couponDoc.minOrderAmount && couponDoc.minOrderAmount > 0 && cartSubtotal < couponDoc.minOrderAmount) {
        return NextResponse.json(
          {
            success: false,
            error: `Coupon "${couponDoc.code}" requires a minimum cart value of ₹${couponDoc.minOrderAmount.toLocaleString("en-IN")}. Current total is ₹${cartSubtotal.toLocaleString("en-IN")}.`,
          },
          { status: 400 }
        );
      }

      // Check eligible items
      let matchingItems: CartItemInput[] = [];
      if (couponDoc.appliesToAll) {
        matchingItems = items;
      } else {
        const eligibleSet = new Set((couponDoc.productIds || []).map((id) => String(id).trim().toLowerCase()));
        matchingItems = items.filter((it) => eligibleSet.has(String(it.id).trim().toLowerCase()));
      }

      if (matchingItems.length === 0) {
        return NextResponse.json(
          {
            success: false,
            error: `Coupon "${couponDoc.code}" is valid only for selected products. Please add the eligible product(s) to your cart to redeem this coupon.`,
          },
          { status: 400 }
        );
      }

      // Calculate discount on matching items
      const matchingSubtotal = matchingItems.reduce(
        (acc, it) => acc + (Number(it.price) || 0) * Math.max(1, Number(it.quantity) || 1),
        0
      );

      const discountType = couponDoc.discountType === "percentage" ? "percentage" : "flat";
      const discountValue = Number(couponDoc.discountValue) || 0;

      let discountAmount = 0;
      if (discountType === "percentage") {
        discountAmount = Math.round(matchingSubtotal * (discountValue / 100));
      } else {
        discountAmount = Math.min(discountValue, matchingSubtotal);
      }
      discountAmount = Math.max(0, Math.min(discountAmount, matchingSubtotal));

      const appliedProductTitle = couponDoc.appliesToAll
        ? "All Products in Cart"
        : matchingItems.length === 1
          ? (matchingItems[0].title || "Selected Product")
          : `${matchingItems.length} Selected Products`;

      return NextResponse.json({
        success: true,
        couponCode: couponDoc.code,
        appliesToAll: Boolean(couponDoc.appliesToAll),
        appliedProductId: couponDoc.appliesToAll ? "ALL" : matchingItems.map((m) => m.id).join(","),
        appliedProductTitle,
        discountType,
        discountValue,
        discountAmount,
        message: `Coupon "${couponDoc.code}" applied successfully! ₹${discountAmount.toLocaleString("en-IN")} discount added on ${appliedProductTitle}.`,
      });
    }

    // 2. Fallback check for legacy SKU-locked coupon stored directly on Product doc
    const matchedProduct = await Product.findOne({
      couponCode: { $regex: new RegExp(`^${rawCoupon.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") },
      couponIsActive: { $ne: false },
    }).lean() as {
      id: string;
      title: string;
      price: number;
      couponCode: string;
      couponDiscountType?: "percentage" | "flat";
      couponDiscountValue?: number;
      couponMinOrderAmount?: number;
      couponIsActive?: boolean;
    } | null;

    if (!matchedProduct || !matchedProduct.couponCode) {
      return NextResponse.json(
        {
          success: false,
          error: `Coupon code "${rawCoupon}" is invalid, expired, or does not exist.`,
        },
        { status: 404 }
      );
    }

    // Check if the cart contains the specific product SKU
    const targetProductId = matchedProduct.id.toLowerCase();
    const matchingCartItem = items.find(
      (it) => String(it.id).trim().toLowerCase() === targetProductId
    );

    if (!matchingCartItem) {
      return NextResponse.json(
        {
          success: false,
          error: `Coupon "${matchedProduct.couponCode}" is only valid for "${matchedProduct.title}" (SKU: ${matchedProduct.id}). Please add this product to your cart to apply this coupon.`,
          requiredProductId: matchedProduct.id,
          requiredProductTitle: matchedProduct.title,
        },
        { status: 400 }
      );
    }

    // Calculate discount strictly for the matching product SKU
    const itemQty = Math.max(1, Number(matchingCartItem.quantity) || 1);
    const itemPrice = typeof matchingCartItem.price === "number" && matchingCartItem.price > 0
      ? matchingCartItem.price
      : matchedProduct.price;

    const itemSubtotal = itemPrice * itemQty;
    const discountType = matchedProduct.couponDiscountType === "percentage" ? "percentage" : "flat";
    const discountValue = Number(matchedProduct.couponDiscountValue) || 0;

    let discountAmount = 0;
    if (discountType === "percentage") {
      discountAmount = Math.round(itemSubtotal * (discountValue / 100));
    } else {
      discountAmount = Math.min(discountValue, itemSubtotal);
    }

    discountAmount = Math.max(0, Math.min(discountAmount, itemSubtotal));

    return NextResponse.json({
      success: true,
      couponCode: matchedProduct.couponCode,
      appliedProductId: matchedProduct.id,
      appliedProductTitle: matchedProduct.title,
      discountType,
      discountValue,
      discountAmount,
      message: `Coupon "${matchedProduct.couponCode}" applied successfully! ₹${discountAmount.toLocaleString("en-IN")} discount added on ${matchedProduct.title}.`,
    });
  } catch (error: unknown) {
    console.error("Coupon validation error:", error);
    const msg = error instanceof Error ? error.message : "Error validating coupon";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
