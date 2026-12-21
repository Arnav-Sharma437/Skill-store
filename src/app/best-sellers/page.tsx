import React from "react";
import CollectionProductsPage from "@/components/CollectionProductsPage";

export default function BestSellersPage() {
  return (
    <CollectionProductsPage
      title="Best Sellers"
      breadcrumbLabel="BEST SELLERS"
      apiUrl="/api/products?bestSellers=true"
      emptyMessage="No Best Seller products tagged yet. Check back soon!"
    />
  );
}
