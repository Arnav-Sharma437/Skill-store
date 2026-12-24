import React from "react";
import ProductDetailClient from "./ProductDetailClient";
import type { Metadata } from "next";
import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db";
import { Product } from "@/lib/schemas";
import { getProductById } from "@/data/categories";

export const dynamic = "force-dynamic";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://www.skillstore.in";

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function toOgImageUrl(rawUrl?: string): string {
  const val = (rawUrl || "").trim();
  if (!val) return `${SITE_URL}/images/logos/Skill%20Store%20Logo.png`;
  if (val.startsWith("http://") || val.startsWith("https://")) {
    // Ensure WhatsApp/social scrapers get a fast, compatible JPEG under size limits
    if (val.includes("res.cloudinary.com") && val.includes("/image/upload/") && !val.includes("f_jpg")) {
      return val.replace("/image/upload/", "/image/upload/f_jpg,q_auto,w_800,c_limit/");
    }
    return val;
  }
  const cleanPath = val.startsWith("/") ? val : `/${val}`;
  return `${SITE_URL}${encodeURI(cleanPath)}`;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const resolved = await params;
  const rawId = resolved?.id || "";
  const id = decodeURIComponent(rawId).trim();

  let titleText = id ? `${id.toUpperCase()} - Skill Store` : "Product Details - Skill Store";
  let descText = "Shop high quality tools and industrial supplies on Skill Store.";
  let imageUrl = "";

  try {
    await connectToDatabase();
    const cleanEscaped = escapeRegex(id);
    const exactInsensitive = new RegExp(`^${cleanEscaped}$`, "i");
    const orConditions: Record<string, unknown>[] = [
      { id },
      { id: { $regex: exactInsensitive } },
      { sku: { $regex: exactInsensitive } },
      { slug: { $regex: exactInsensitive } },
      { "variants.sku": { $regex: exactInsensitive } },
    ];
    if (mongoose.Types.ObjectId.isValid(id)) {
      orConditions.push({ _id: new mongoose.Types.ObjectId(id) });
    }

    const dbProduct = (await Product.findOne({ $or: orConditions })
      .select("title price imageUrl description")
      .lean()) as {
      title?: string;
      price?: number;
      imageUrl?: string;
      description?: string[];
    } | null;

    if (dbProduct) {
      if (dbProduct.title) {
        titleText = dbProduct.title;
      }
      const priceLabel =
        typeof dbProduct.price === "number" && dbProduct.price > 0
          ? `₹${dbProduct.price.toLocaleString("en-IN")} — `
          : "";
      const firstDesc =
        Array.isArray(dbProduct.description) && dbProduct.description.length > 0
          ? dbProduct.description[0]
          : "Genuine industrial & cleaning equipment at Skill Store.";
      descText = `${priceLabel}${firstDesc}`.slice(0, 160);
      imageUrl = dbProduct.imageUrl || "";
    }
  } catch {
    // Fallback to static catalog below if DB unavailable
  }

  if (!imageUrl) {
    const staticProd = getProductById(id) || getProductById(id.toLowerCase()) || getProductById(id.toUpperCase());
    if (staticProd) {
      titleText = staticProd.title;
      descText = `₹${staticProd.price.toLocaleString("en-IN")} — Genuine product at Skill Store.`;
      imageUrl = staticProd.imageUrl || "";
    }
  }

  const absoluteImageUrl = toOgImageUrl(imageUrl);
  const productPageUrl = `${SITE_URL}/product/${encodeURIComponent(id)}`;

  return {
    title: `${titleText} | Skill Store`,
    description: descText,
    openGraph: {
      title: titleText,
      description: descText,
      url: productPageUrl,
      siteName: "Skill Store",
      type: "website",
      images: [
        {
          url: absoluteImageUrl,
          width: 800,
          height: 800,
          alt: titleText,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: titleText,
      description: descText,
      images: [absoluteImageUrl],
    },
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolved = await params;
  const rawId = resolved?.id || "";
  const id = decodeURIComponent(rawId).trim();

  return <ProductDetailClient initialId={id} />;
}
