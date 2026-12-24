import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/db/mongodb";
import AnalyticsEvent from "@/models/AnalyticsEvent";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(req: NextRequest) {
  try {
    await dbConnect();
    const { searchParams } = new URL(req.url);
    const daysParam = searchParams.get("days") || "30";
    const eventTypeFilter = searchParams.get("eventType") || "all";

    const dateQuery: Record<string, unknown> = {};
    if (daysParam !== "all") {
      const days = Math.max(1, parseInt(daysParam, 10) || 30);
      const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
      dateQuery.createdAt = { $gte: since };
    }

    const [
      totalAddToCart,
      totalCartVisits,
      totalCheckoutClicks,
      uniqueAddToCartVisitors,
      uniqueCartVisitors,
      uniqueCheckoutVisitors,
      events,
    ] = await Promise.all([
      AnalyticsEvent.countDocuments({ ...dateQuery, eventType: "add_to_cart" }),
      AnalyticsEvent.countDocuments({ ...dateQuery, eventType: "cart_visit" }),
      AnalyticsEvent.countDocuments({ ...dateQuery, eventType: "checkout_click" }),
      AnalyticsEvent.distinct("visitorId", { ...dateQuery, eventType: "add_to_cart" }).then((r) => r.length),
      AnalyticsEvent.distinct("visitorId", { ...dateQuery, eventType: "cart_visit" }).then((r) => r.length),
      AnalyticsEvent.distinct("visitorId", { ...dateQuery, eventType: "checkout_click" }).then((r) => r.length),
      AnalyticsEvent.find(
        eventTypeFilter !== "all" ? { ...dateQuery, eventType: eventTypeFilter } : dateQuery
      )
        .sort({ createdAt: -1 })
        .limit(150)
        .lean(),
    ]);

    return NextResponse.json(
      {
        success: true,
        summary: {
          totalAddToCart,
          totalCartVisits,
          totalCheckoutClicks,
          uniqueAddToCartVisitors,
          uniqueCartVisitors,
          uniqueCheckoutVisitors,
        },
        events,
      },
      { headers: { "Cache-Control": "no-store, no-cache, must-revalidate" } }
    );
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to load analytics";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
