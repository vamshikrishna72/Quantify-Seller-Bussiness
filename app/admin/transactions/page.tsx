import * as React from 'react';
import { dbService } from '@/lib/db-service';
import { getSession } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { TransactionsManager } from './transactions-manager';

export const revalidate = 0;

export default async function AdminTransactionsPage() {
  const session = await getSession();
  if (!session || session.role !== 'ADMIN') redirect('/login');

  const rawQuotations = await dbService.getQuotations();
  const rawOrders = await dbService.getOrders();

  const quotations = JSON.parse(JSON.stringify(rawQuotations));
  const orders = JSON.parse(JSON.stringify(rawOrders));

  return (
    <div className="space-y-6">
      <div className="flex flex-col space-y-1.5 text-left">
        <h1 className="text-3xl font-extrabold tracking-tight">Quotations & Orders</h1>
        <p className="text-sm text-muted-foreground">
          Monitor all quotations, update order fulfillment timelines, cancel orders (restoring stock levels), and audit unit conversions.
        </p>
      </div>

      <TransactionsManager initialQuotations={quotations} initialOrders={orders} />
    </div>
  );
}
