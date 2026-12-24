import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import dbConnect from "@/lib/db/mongodb";
import AnalyticsEvent from "@/models/AnalyticsEvent";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      eventType,
      visitorId,
      userName,
      userEmail,
      userPhone,
      items,
      cartTotal,
      paymentMode,
      city,
      state,
    } = body;

    if (!["add_to_cart", "cart_visit", "checkout_click"].includes(eventType)) {
      return NextResponse.json({ success: false, error: "Invalid event type" }, { status: 400 });
    }

    const session = await getServerSession(authOptions).catch(() => null);
    await dbConnect();

    const finalName = String(userName || session?.user?.name || "").trim();
    const finalEmail = String(userEmail || session?.user?.email || "").trim().toLowerCase();
    const finalPhone = String(userPhone || "").trim();

    const cleanItems = Array.isArray(items)
      ? items.slice(0, 20).map((it: { productId?: string; id?: string; title?: string; price?: number; quantity?: number }) => ({
          productId: String(it.productId || it.id || ""),
          title: String(it.title || ""),
          price: Number(it.price) || 0,
          quantity: Math.max(1, Number(it.quantity) || 1),
        }))
      : [];

    await AnalyticsEvent.create({
      eventType,
      visitorId: String(visitorId || "anonymous").slice(0, 80),
      userName: finalName,
      userEmail: finalEmail,
      userPhone: finalPhone,
      items: cleanItems,
      cartTotal: Number(cartTotal) || 0,
      paymentMode: String(paymentMode || ""),
      city: String(city || "").trim(),
      state: String(state || "").trim(),
    });

    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    console.error("Analytics track error:", err);
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
