import * as React from 'react';
import { dbService } from '@/lib/db-service';
import { getSession } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { QuotationBrowser } from './quotation-browser';

export const revalidate = 0;

export default async function SellerQuotationsPage() {
  const session = await getSession();
  if (!session) redirect('/login');

  const rawQuotations = await dbService.getQuotations();
  const quotations = JSON.parse(JSON.stringify(rawQuotations)).filter(
    (q: any) => q.userId === session.id
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col space-y-1.5 text-left">
        <h1 className="text-3xl font-extrabold tracking-tight">Quotations Manager</h1>
        <p className="text-sm text-muted-foreground">
          View, update, export, and convert your quotation sheets to active sales orders.
        </p>
      </div>

      <QuotationBrowser initialQuotations={quotations} />
    </div>
  );
}
