import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db";
import { Coupon } from "@/lib/schemas";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  try {
    await connectToDatabase();
    const coupons = await Coupon.find({}).sort({ createdAt: -1 });
    return NextResponse.json(
      { success: true, data: coupons },
      { headers: { "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate" } }
    );
  } catch (error: unknown) {
    const errMessage = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ success: false, error: errMessage }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    await connectToDatabase();
    const body = await req.json();
    const {
      id,
      code,
      description,
      discountType,
      discountValue,
      minOrderAmount,
      appliesToAll,
      productIds,
      isActive,
      showOnProductPage,
    } = body;

    const cleanCode = (code || "").trim().toUpperCase();
    if (!cleanCode) {
      return NextResponse.json({ success: false, error: "Coupon code is required" }, { status: 400 });
    }

    const val = Number(discountValue);
    if (isNaN(val) || val <= 0) {
      return NextResponse.json({ success: false, error: "Discount value must be greater than 0" }, { status: 400 });
    }

    if (discountType === "percentage" && val > 100) {
      return NextResponse.json({ success: false, error: "Percentage discount cannot exceed 100%" }, { status: 400 });
    }

    const cleanId = (id || "").trim() || `coupon_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

    // Check if code already exists
    const existing = await Coupon.findOne({
      code: cleanCode,
    });
    if (existing) {
      return NextResponse.json({ success: false, error: `Coupon code "${cleanCode}" already exists. Please choose a different code.` }, { status: 400 });
    }

    const newCoupon = await Coupon.create({
      id: cleanId,
      code: cleanCode,
      description: (description || "").trim(),
      discountType: discountType === "percentage" ? "percentage" : "flat",
      discountValue: val,
      minOrderAmount: Number(minOrderAmount) || 0,
      appliesToAll: Boolean(appliesToAll),
      productIds: Array.isArray(productIds) ? productIds.map(String) : [],
      isActive: isActive !== false,
      showOnProductPage: Boolean(showOnProductPage),
    });

    return NextResponse.json(
      { success: true, data: newCoupon, message: "Coupon created successfully" },
      { headers: { "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate" } }
    );
  } catch (error: unknown) {
    const errMessage = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ success: false, error: errMessage }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    await connectToDatabase();
    const body = await req.json();
    const {
      id,
      code,
      description,
      discountType,
      discountValue,
      minOrderAmount,
      appliesToAll,
      productIds,
      isActive,
      showOnProductPage,
    } = body;

    const cleanId = (id || "").trim();
    if (!cleanId) {
      return NextResponse.json({ success: false, error: "Coupon ID is required" }, { status: 400 });
    }

    const updateFields: Record<string, unknown> = {};

    if (code !== undefined) {
      const cleanCode = String(code).trim().toUpperCase();
      if (!cleanCode) {
        return NextResponse.json({ success: false, error: "Coupon code cannot be empty" }, { status: 400 });
      }

      // Check if duplicate with another coupon
      const duplicate = await Coupon.findOne({
        code: cleanCode,
        id: { $ne: cleanId },
      });
      if (duplicate) {
        return NextResponse.json({ success: false, error: `Coupon code "${cleanCode}" already exists on another coupon.` }, { status: 400 });
      }
      updateFields.code = cleanCode;
    }

    if (description !== undefined) {
      updateFields.description = String(description).trim();
    }

    if (discountType !== undefined) {
      updateFields.discountType = discountType === "percentage" ? "percentage" : "flat";
    }

    if (discountValue !== undefined) {
      const val = Number(discountValue);
      if (isNaN(val) || val <= 0) {
        return NextResponse.json({ success: false, error: "Discount value must be greater than 0" }, { status: 400 });
      }
      updateFields.discountValue = val;
    }

    if (minOrderAmount !== undefined) {
      updateFields.minOrderAmount = Math.max(0, Number(minOrderAmount) || 0);
    }

    if (appliesToAll !== undefined) {
      updateFields.appliesToAll = Boolean(appliesToAll);
    }

    if (productIds !== undefined) {
      updateFields.productIds = Array.isArray(productIds) ? productIds.map(String) : [];
    }

    if (isActive !== undefined) {
      updateFields.isActive = Boolean(isActive);
    }
    if (showOnProductPage !== undefined) {
      updateFields.showOnProductPage = Boolean(showOnProductPage);
    }

    const updatedCoupon = await Coupon.findOneAndUpdate(
      { id: cleanId },
      { $set: updateFields },
      { new: true }
    );

    if (!updatedCoupon) {
      return NextResponse.json({ success: false, error: "Coupon not found" }, { status: 404 });
    }

    return NextResponse.json(
      { success: true, data: updatedCoupon, message: "Coupon updated successfully" },
      { headers: { "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate" } }
    );
  } catch (error: unknown) {
    const errMessage = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ success: false, error: errMessage }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    await connectToDatabase();
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id || !id.trim()) {
      return NextResponse.json({ success: false, error: "Missing coupon ID" }, { status: 400 });
    }

    const cleanId = id.trim();
    const isObjId = mongoose.Types.ObjectId.isValid(cleanId);

    const deleteFilter: Record<string, unknown>[] = [
      { id: cleanId },
      { code: cleanId.toUpperCase() },
    ];
    if (isObjId) {
      deleteFilter.push({ _id: new mongoose.Types.ObjectId(cleanId) });
    }

    const deleted = await Coupon.findOneAndDelete({ $or: deleteFilter });

    if (!deleted) {
      return NextResponse.json({ success: false, error: "Coupon not found or already deleted" }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: `Coupon "${deleted.code}" deleted successfully` });
  } catch (error: unknown) {
    const errMessage = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ success: false, error: errMessage }, { status: 500 });
  }
}
