import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

// Coupons are private / checkout-only and must not be publicly listed on the storefront.
// Validation happens exclusively via POST /api/coupon/validate on the checkout page.
export async function GET() {
  return NextResponse.json(
    { success: true, coupon: null, coupons: [] },
    { headers: { "Cache-Control": "no-store, no-cache, must-revalidate" } }
  );
}
