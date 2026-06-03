import * as React from 'react';
import { dbService } from '@/lib/db-service';
import { getSession } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { ProductsManager } from './products-manager';

export const revalidate = 0;

export default async function AdminProductsPage() {
  const session = await getSession();
  if (!session || session.role !== 'ADMIN') redirect('/login');

  const rawProducts = await dbService.getProducts();
  const rawCategories = await dbService.getCategories();

  const products = JSON.parse(JSON.stringify(rawProducts));
  const categories = JSON.parse(JSON.stringify(rawCategories));

  return (
    <div className="space-y-6">
      <div className="flex flex-col space-y-1.5 text-left">
        <h1 className="text-3xl font-extrabold tracking-tight">Product Management</h1>
        <p className="text-sm text-muted-foreground">
          Define SKU catalog inventory items, base unit scales, base pricing models, and low-level warning thresholds.
        </p>
      </div>

      <ProductsManager products={products} categories={categories} />
    </div>
  );
}
