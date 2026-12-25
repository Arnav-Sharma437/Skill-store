import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import { Coupon } from "@/lib/schemas";

export const dynamic = "force-dynamic";
export const revalidate = 0;

// Only returns coupons explicitly marked showOnProductPage: true.
// Special/private customer coupons remain completely hidden from the storefront.
export async function GET(req: NextRequest) {
  try {
    await connectToDatabase();
    const { searchParams } = new URL(req.url);
    const productId = (searchParams.get("productId") || "").trim();

    const query: Record<string, unknown> = {
      isActive: true,
      showOnProductPage: true,
    };

    if (productId) {
      const escaped = productId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      query.$or = [
        { appliesToAll: true },
        { productIds: { $regex: new RegExp(`^${escaped}$`, "i") } },
      ];
    }

    const coupons = await Coupon.find(query)
      .select("code description discountType discountValue minOrderAmount appliesToAll")
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json(
      {
        success: true,
        coupons: coupons || [],
        coupon: coupons && coupons.length > 0 ? coupons[0] : null,
      },
      { headers: { "Cache-Control": "no-store, no-cache, must-revalidate" } }
    );
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to fetch coupons";
    return NextResponse.json({ success: false, error: msg, coupons: [] }, { status: 500 });
  }
}
