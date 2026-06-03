import * as React from 'react';
import { getSession } from '@/lib/auth';
import { dbService } from '@/lib/db-service';
import { BuyerPortal } from '@/components/buyer/buyer-portal';
import { redirect } from 'next/navigation';

export const revalidate = 0;

export default async function BuyerDashboardPage() {
  const session = await getSession();

  if (!session || session.role !== 'BUYER') {
    redirect('/login');
  }

  // Fetch product listings, quotations, and orders
  const products = await dbService.getProducts();
  const quotations = await dbService.getQuotationsByEmail(session.email);
  const orders = await dbService.getOrdersByEmail(session.email);

  // Cast prisma Decimal types to plain Numbers for client components serialization safety
  const plainProducts = products.map((p: any) => ({
    id: p.id,
    name: p.name,
    sku: p.sku,
    description: p.description || '',
    baseUnit: p.baseUnit as 'G' | 'ML' | 'UNIT',
    pricePerBaseUnit: Number(p.pricePerBaseUnit),
    stockQuantity: Number(p.stockQuantity),
  }));

  const plainQuotations = quotations.map((q: any) => ({
    id: q.id,
    clientName: q.clientName,
    clientEmail: q.clientEmail,
    status: q.status as 'DRAFT' | 'SENT' | 'ACCEPTED' | 'REJECTED' | 'EXPIRED' | 'CONVERTED_TO_ORDER',
    totalAmount: Number(q.totalAmount),
    createdAt: q.createdAt.toString(),
    items: q.items.map((item: any) => ({
      id: item.id,
      productId: item.productId,
      enteredQuantity: Number(item.enteredQuantity),
      enteredUnit: item.enteredUnit,
      conversionFactor: Number(item.conversionFactor),
      convertedQuantity: Number(item.convertedQuantity),
      pricePerBaseUnit: Number(item.pricePerBaseUnit),
      calculatedAmount: Number(item.calculatedAmount),
      product: {
        name: item.product?.name || 'Unknown Item',
        sku: item.product?.sku || '',
        baseUnit: item.product?.baseUnit || 'UNIT',
      }
    }))
  }));

  const plainOrders = orders.map((o: any) => ({
    id: o.id,
    clientName: o.clientName,
    clientEmail: o.clientEmail,
    status: o.status as 'PENDING' | 'PROCESSING' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED',
    totalAmount: Number(o.totalAmount),
    createdAt: o.createdAt.toString(),
    items: o.items.map((item: any) => ({
      id: item.id,
      productId: item.productId,
      enteredQuantity: Number(item.enteredQuantity),
      enteredUnit: item.enteredUnit,
      conversionFactor: Number(item.conversionFactor),
      convertedQuantity: Number(item.convertedQuantity),
      pricePerBaseUnit: Number(item.pricePerBaseUnit),
      calculatedAmount: Number(item.calculatedAmount),
      product: {
        name: item.product?.name || 'Unknown Item',
        sku: item.product?.sku || '',
        baseUnit: item.product?.baseUnit || 'UNIT',
      }
    }))
  }));

  return (
    <div className="space-y-6">
      <div className="text-left border-b border-border/60 pb-6">
        <h1 className="text-3xl font-extrabold tracking-tight text-white">Client Portal</h1>
        <p className="text-sm text-zinc-400 mt-1">
          Welcome to your self-service procurement account. Accept quote sheets and monitor inventory fulfillment tracking.
        </p>
      </div>

      <BuyerPortal 
        products={plainProducts} 
        initialQuotations={plainQuotations} 
        initialOrders={plainOrders} 
      />
    </div>
  );
}
