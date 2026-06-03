import * as React from 'react';
import { dbService } from '@/lib/db-service';
import { getSession } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { InventoryDashboard } from './inventory-dashboard';

export const revalidate = 0;

export default async function AdminInventoryPage() {
  const session = await getSession();
  if (!session || session.role !== 'ADMIN') redirect('/login');

  const rawProducts = await dbService.getProducts();
  const rawLogs = await dbService.getInventoryLogs();

  const products = JSON.parse(JSON.stringify(rawProducts));
  const logs = JSON.parse(JSON.stringify(rawLogs));

  return (
    <div className="space-y-6">
      <div className="flex flex-col space-y-1.5 text-left">
        <h1 className="text-3xl font-extrabold tracking-tight">Stock Adjustments & Logs</h1>
        <p className="text-sm text-muted-foreground">
          Manually adjust stock quantities and audit historical change logs of catalog products.
        </p>
      </div>

      <InventoryDashboard products={products} initialLogs={logs} />
    </div>
  );
}
