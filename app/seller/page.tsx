import * as React from 'react';
import { dbService } from '@/lib/db-service';
import { SellerCatalog } from './seller-catalog';

// Next.js page options: disable caching for hot-reload seed testing
export const revalidate = 0;

export default async function SellerDashboardPage() {
  // Fetch products and categories directly on the server
  const rawProducts = await dbService.getProducts();
  const rawCategories = await dbService.getCategories();

  // Ensure plain-object serialization compatibility
  const products = JSON.parse(JSON.stringify(rawProducts));
  const categories = JSON.parse(JSON.stringify(rawCategories));

  return (
    <div className="space-y-6">
      <div className="flex flex-col space-y-1.5">
        <h1 className="text-3xl font-extrabold tracking-tight">Product Catalog</h1>
        <p className="text-sm text-muted-foreground">
          Browse products, perform live unit conversions, and build orders or quotation sheets.
        </p>
      </div>

      <SellerCatalog products={products} categories={categories} />
    </div>
  );
}
