import React from "react";
import CollectionProductsPage from "@/components/CollectionProductsPage";

export default function TopDealsPage() {
  return (
    <CollectionProductsPage
      title="Top Deals"
      breadcrumbLabel="TOP DEALS"
      apiUrl="/api/products?topDeals=true"
      emptyMessage="No Top Deal products tagged yet. Check back soon!"
    />
  );
}
