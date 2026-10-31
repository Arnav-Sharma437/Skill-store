import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import { Coupon, Product } from "@/lib/schemas";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(req: NextRequest) {
  try {
    await connectToDatabase();
    const { searchParams } = new URL(req.url);
    const productId = searchParams.get("productId")?.trim();

    if (productId) {
      // Find active coupon that applies to this product:
      // 1. appliesToAll === true AND isActive !== false
      // 2. OR productIds contains productId (case-insensitive) AND isActive !== false
      const allActiveCoupons = await Coupon.find({ isActive: { $ne: false } }).sort({ createdAt: -1 }).lean();
      
      const pIdLower = productId.toLowerCase();
      const matched = allActiveCoupons.find((c) => {
        if (c.appliesToAll) return true;
        return Array.isArray(c.productIds) && c.productIds.some((id: string) => String(id).toLowerCase() === pIdLower);
      });

      if (matched) {
        return NextResponse.json({
          success: true,
          coupon: {
            id: matched.id,
            code: matched.code,
            description: matched.description || "",
            discountType: matched.discountType,
            discountValue: matched.discountValue,
            minOrderAmount: matched.minOrderAmount || 0,
            appliesToAll: matched.appliesToAll,
          },
        });
      }

      // Fallback check on Product.couponCode
      const prod = await Product.findOne({
        id: productId,
        couponCode: { $exists: true, $ne: "" },
        couponIsActive: { $ne: false },
      }).lean();

      if (prod && prod.couponCode) {
        return NextResponse.json({
          success: true,
          coupon: {
            id: prod.id,
            code: prod.couponCode,
            description: "",
            discountType: prod.couponDiscountType || "flat",
            discountValue: prod.couponDiscountValue || 0,
            minOrderAmount: prod.couponMinOrderAmount || 0,
            appliesToAll: false,
          },
        });
      }

      return NextResponse.json({ success: true, coupon: null });
    }

    // No productId query: return all active coupons
    const coupons = await Coupon.find({ isActive: { $ne: false } })
      .select("id code description discountType discountValue minOrderAmount appliesToAll productIds")
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({ success: true, coupons });
  } catch (error: unknown) {
    const errMessage = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ success: false, error: errMessage }, { status: 500 });
  }
}
