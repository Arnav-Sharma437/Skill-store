import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import { Product } from "@/lib/schemas";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(req: NextRequest) {
  try {
    await connectToDatabase();
    const { searchParams } = new URL(req.url);

    const brand = searchParams.get("brand");
    const category = searchParams.get("category");
    const subCategory = searchParams.get("subCategory");
    const search = searchParams.get("search");
    const bestSeller = searchParams.get("bestSeller") || searchParams.get("isBestSeller") || searchParams.get("bestSellers");
    const topDeals = searchParams.get("topDeals") || searchParams.get("isTopDeal");
    const inStockOnly = searchParams.get("inStockOnly") === "true";
    const limit = searchParams.get("limit") ? parseInt(searchParams.get("limit")!) : 0;

    const query: Record<string, unknown> = {};

    if (bestSeller === "true") {
      query.isBestSeller = true;
    }

    if (topDeals === "true") {
      query.isTopDeal = true;
    }

    if (inStockOnly) {
      query.inStock = true;
    }


    if (brand && brand !== "all") {
      query.brand = { $regex: new RegExp(`^${brand.trim()}$`, "i") };
    }

    const andConditions: Record<string, unknown>[] = [];

    if (category && category !== "all") {
      const catClean = category.trim().toLowerCase();
      const catSpace = catClean.replace(/-/g, " ");
      const catDash = catClean.replace(/\s+/g, "-");
      const r1 = new RegExp(`^${catClean}$`, "i");
      const r2 = new RegExp(`^${catSpace}$`, "i");
      const r3 = new RegExp(`^${catDash}$`, "i");
      andConditions.push({
        $or: [
          { category: { $regex: r1 } },
          { category: { $regex: r2 } },
          { category: { $regex: r3 } },
          { mainCategory: { $regex: r1 } },
          { mainCategory: { $regex: r2 } },
          { mainCategory: { $regex: r3 } },
        ],
      });
    }

    if (subCategory && subCategory !== "all") {
      query.subCategory = { $regex: new RegExp(`^${subCategory.trim()}$`, "i") };
    }

    if (search && search.trim()) {
      const searchRegex = new RegExp(search.trim(), "i");
      andConditions.push({
        $or: [
          { title: searchRegex },
          { id: searchRegex },
          { brand: searchRegex },
          { category: searchRegex },
          { mainCategory: searchRegex },
          { subCategory: searchRegex },
        ],
      });
    }

    if (andConditions.length > 0) {
      query.$and = andConditions;
    }

    const rawProducts = await Product.find(query).lean();

    // Sort products by custom order ascending (1, 2, 3...), then by newest date descending
    const products = (rawProducts as (typeof rawProducts[0] & { order?: number; createdAt?: string | Date })[]).sort((a, b) => {
      const orderA = typeof a.order === "number" && a.order > 0 ? a.order : 999999;
      const orderB = typeof b.order === "number" && b.order > 0 ? b.order : 999999;
      if (orderA !== orderB) {
        return orderA - orderB;
      }
      const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return dateB - dateA;
    });

    const finalProducts = limit > 0 ? products.slice(0, limit) : products;

    return NextResponse.json(
      {
        success: true,
        count: finalProducts.length,
        data: finalProducts
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate"
        }
      }
    );
  } catch (error: unknown) {
    const errMessage = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ success: false, error: errMessage }, { status: 500 });
  }
}
