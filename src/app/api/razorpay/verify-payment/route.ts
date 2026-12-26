import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import dbConnect from "@/lib/db/mongodb";
import Order from "@/models/Order";
import { Product } from "@/lib/schemas";
import { verifyPaymentSignature, calculateVerifiedOrder } from "@/lib/razorpay";
import { createShiprocketOrder, estimatePackageSpecs } from "@/lib/shiprocket";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      items,
      customerDetails,
      shippingAddress,
      receipt,
      couponCode,
      paymentMode,
    } = body;
    const isPartialCod = paymentMode === "partial_cod";

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return NextResponse.json(
        {
          success: false,
          error: "Missing required Razorpay payment verification parameters.",
        },
        { status: 400 }
      );
    }

    // 1. Verify Razorpay Payment Signature with HMAC SHA256
    const isSignatureValid = verifyPaymentSignature({
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      razorpaySignature: razorpay_signature,
    });

    if (!isSignatureValid) {
      console.error(
        `Invalid Razorpay payment signature for order: ${razorpay_order_id}, payment: ${razorpay_payment_id}`
      );
      return NextResponse.json(
        { success: false, error: "Payment signature verification failed." },
        { status: 400 }
      );
    }

    // 2. Connect to MongoDB
    await dbConnect();

    // Check if order already saved (idempotency check)
    const existingOrder = await Order.findOne({ razorpayOrderId: razorpay_order_id });
    if (existingOrder) {
      return NextResponse.json({
        success: true,
        orderNumber: existingOrder.orderNumber,
        orderId: existingOrder._id.toString(),
        grandTotal: existingOrder.grandTotal,
        paymentStatus: existingOrder.paymentStatus,
        shiprocketStatus: existingOrder.shiprocketStatus,
        shiprocketTrackingUrl: existingOrder.shiprocketTrackingUrl,
        message: "Order already verified and recorded.",
      });
    }

    // 3. Recalculate verified items & totals securely with coupon
    const verifiedOrder = await calculateVerifiedOrder(items, couponCode);
    const advancePaid = isPartialCod
      ? Math.max(1, Math.round(verifiedOrder.grandTotal * 0.3))
      : verifiedOrder.grandTotal;
    const codAmount = isPartialCod
      ? Math.max(0, verifiedOrder.grandTotal - advancePaid)
      : 0;

    // 4. Resolve session & user details
    const session = await getServerSession(authOptions);
    const userId = session?.user?.id || null;
    const enteredEmail = (customerDetails?.email || shippingAddress?.email || "").toLowerCase().trim();
    const sessionEmail = (session?.user?.email || "").toLowerCase().trim();
    const userEmail = (
      (enteredEmail && !enteredEmail.endsWith("@customer.skillstore.in") ? enteredEmail : "") ||
      (sessionEmail && !sessionEmail.endsWith("@customer.skillstore.in") ? sessionEmail : "") ||
      enteredEmail ||
      sessionEmail ||
      "customer@skillstore.in"
    );
    const userName =
      session?.user?.name ||
      customerDetails?.name ||
      shippingAddress?.name ||
      "Skill Store Customer";
    const userPhone = customerDetails?.phone || shippingAddress?.phone || "";

    // 5. Generate human-readable Order Number
    const orderNumber = `SKILL-${new Date().getFullYear()}-${Date.now().toString().slice(-5)}${Math.floor(
      100 + Math.random() * 900
    )}`;

    // Estimate package logistics specs
    const specs = estimatePackageSpecs(verifiedOrder.items);

    // 6. Save verified Order into MongoDB
    const newOrder = new Order({
      orderNumber,
      userId: userId || undefined,
      userEmail,
      userName,
      userPhone,
      items: verifiedOrder.items,
      subtotal: verifiedOrder.subtotal,
      gst: verifiedOrder.gst,
      shipping: verifiedOrder.shipping,
      couponCode: verifiedOrder.couponCode || undefined,
      couponDiscount: verifiedOrder.couponDiscount || 0,
      couponAppliedProductId: verifiedOrder.couponAppliedProductId || undefined,
      grandTotal: verifiedOrder.grandTotal,
      currency: "INR",
      paymentStatus: "paid",
      orderStatus: "processing",
      paymentMethod: isPartialCod ? "Partial COD (30% Prepaid)" : "Razorpay",
      isPartialCod,
      advancePaid,
      codAmount,
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      razorpaySignature: razorpay_signature,
      shippingAddress: shippingAddress || {},
      receipt: receipt || "",
      weight: specs.weightKg,
      dimensions: {
        length: specs.lengthCm,
        breadth: specs.breadthCm,
        height: specs.heightCm,
      },
      shiprocketStatus: "pending_shipment",
    });

    const createdOrder = await newOrder.save();

    // 6b. Automatically reduce product & variant inventory quantities
    if (verifiedOrder.items && Array.isArray(verifiedOrder.items)) {
      for (const orderItem of verifiedOrder.items) {
        try {
          const rawId = (orderItem.productId || "").trim();
          if (!rawId) continue;

          const isObjectId = /^[0-9a-fA-F]{24}$/.test(rawId);
          const dbProd = await Product.findOne(
            isObjectId ? { $or: [{ _id: rawId }, { id: rawId }] } : { id: rawId }
          );

          if (dbProd) {
            const reduceQty = Math.max(1, Math.floor(Number(orderItem.quantity) || 1));
            const currentStock = typeof dbProd.stockQuantity === "number" ? dbProd.stockQuantity : 10;
            const updatedStock = Math.max(0, currentStock - reduceQty);
            dbProd.stockQuantity = updatedStock;
            if (updatedStock <= 0) {
              dbProd.inStock = false;
            }

            // Also check and decrement matching variant stock if product has variants
            if (dbProd.variants && Array.isArray(dbProd.variants)) {
              dbProd.variants.forEach((v: { sku?: string; name?: string; stockQuantity?: number; inStock?: boolean }) => {
                const skuMatch = Boolean(v.sku && v.sku.toLowerCase() === rawId.toLowerCase());
                const titleMatch = Boolean(v.name && orderItem.title && orderItem.title.toLowerCase().includes(v.name.toLowerCase()));
                if (skuMatch || titleMatch) {
                  const currentVarStock = typeof v.stockQuantity === "number" ? v.stockQuantity : 10;
                  const updatedVarStock = Math.max(0, currentVarStock - reduceQty);
                  v.stockQuantity = updatedVarStock;
                  if (updatedVarStock <= 0) {
                    v.inStock = false;
                  }
                }
              });
            }

            await dbProd.save();
          }
        } catch (stockErr) {
          console.error("Auto stock reduction error for item:", orderItem.productId, stockErr);
        }
      }
    }

    // 7. Automatic Shiprocket Order Creation (creates NEW order only; NO auto-ship / NO auto-assign courier)
    try {
      const shiprocketResult = await createShiprocketOrder(createdOrder);
      if (shiprocketResult.success) {
        createdOrder.shiprocketOrderId = shiprocketResult.shiprocketOrderId || "";
        createdOrder.shiprocketShipmentId = shiprocketResult.shipmentId || "";
        createdOrder.shiprocketAwbCode = shiprocketResult.awbCode || "";
        createdOrder.shiprocketCourierName = shiprocketResult.courierName || "";
        createdOrder.shiprocketStatus = shiprocketResult.status || "CREATED";
        createdOrder.shiprocketTrackingUrl = shiprocketResult.trackingUrl || "";
        createdOrder.orderStatus = "confirmed";
        await createdOrder.save();
      } else {
        createdOrder.shipmentError = shiprocketResult.error || "Shipment creation failed";
        createdOrder.shiprocketStatus = "pending_shipment";
        await createdOrder.save();
      }
    } catch (shipErr) {
      console.error("Automatic Shiprocket creation error:", shipErr);
      createdOrder.shipmentError =
        shipErr instanceof Error ? shipErr.message : "Shiprocket network exception";
      createdOrder.shiprocketStatus = "pending_shipment";
      await createdOrder.save();
    }

    return NextResponse.json({
      success: true,
      orderNumber: createdOrder.orderNumber,
      orderId: (createdOrder._id as { toString(): string }).toString(),
      grandTotal: createdOrder.grandTotal,
      isPartialCod: Boolean(createdOrder.isPartialCod),
      advancePaid: createdOrder.advancePaid || createdOrder.grandTotal,
      codAmount: createdOrder.codAmount || 0,
      items: createdOrder.items,
      paymentStatus: "paid",
      orderStatus: createdOrder.orderStatus,
      shiprocketStatus: createdOrder.shiprocketStatus,
      shiprocketTrackingUrl: createdOrder.shiprocketTrackingUrl,
      message: "Payment successfully verified and order confirmed!",
    });
  } catch (error: unknown) {
    console.error("Error verifying Razorpay payment:", error);
    const errorMessage =
      error instanceof Error ? error.message : "Failed to verify payment.";
    return NextResponse.json(
      { success: false, error: errorMessage },
      { status: 500 }
    );
  }
}
