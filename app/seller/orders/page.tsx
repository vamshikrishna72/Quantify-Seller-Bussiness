import * as React from 'react';
import { dbService } from '@/lib/db-service';
import { getSession } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatCurrency, formatQuantity } from '@/lib/pricing';
import { ClipboardList, Calendar, DollarSign, Package } from 'lucide-react';

export const revalidate = 0;

export default async function SellerOrdersPage() {
  const session = await getSession();
  if (!session) redirect('/login');

  const rawOrders = await dbService.getOrders();
  const orders = JSON.parse(JSON.stringify(rawOrders)).filter(
    (o: any) => o.userId === session.id
  );

  const getStatusBadge = (status: string) => {
    if (status === 'PENDING') return <Badge variant="warning">Pending</Badge>;
    if (status === 'PROCESSING') return <Badge variant="info">Processing</Badge>;
    if (status === 'SHIPPED') return <Badge className="bg-indigo-500/10 text-indigo-500 hover:bg-indigo-500/15 border-none">Shipped</Badge>;
    if (status === 'DELIVERED') return <Badge variant="success">Delivered</Badge>;
    return <Badge variant="destructive">Cancelled</Badge>;
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex flex-col space-y-1.5 text-left">
        <h1 className="text-3xl font-extrabold tracking-tight">Sales Order History</h1>
        <p className="text-sm text-muted-foreground">
          Track fulfillment status and review conversion audits of all orders you placed.
        </p>
      </div>

      {orders.length > 0 ? (
        <div className="space-y-4">
          {orders.map((order: any) => (
            <Card key={order.id} className="border-border bg-card/60 backdrop-blur-md overflow-hidden">
              <CardHeader className="bg-muted/20 border-b border-border/60 p-4">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                  <div className="text-left">
                    <span className="text-[10px] font-mono text-indigo-600 dark:text-indigo-400 font-bold">
                      ORDER ID: #{order.id.slice(0, 8).toUpperCase()}
                    </span>
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-0.5">
                      <Calendar className="h-3 w-3" />
                      {new Date(order.createdAt).toLocaleString()}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <span className="text-[10px] text-muted-foreground uppercase block font-medium">Order Amount</span>
                      <span className="text-sm font-bold font-mono">{formatCurrency(order.totalAmount)}</span>
                    </div>
                    {getStatusBadge(order.status)}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-4">
                {/* Client Info */}
                <div className="text-xs text-left text-muted-foreground border-b border-border/40 pb-2 mb-3">
                  <strong>Client Name:</strong> {order.clientName} <span className="mx-2">|</span> <strong>Email:</strong> {order.clientEmail}
                </div>

                {/* Items */}
                <div className="space-y-2">
                  {order.items.map((item: any) => (
                    <div key={item.id} className="flex justify-between items-start text-xs text-left bg-background/40 p-2.5 rounded border border-border/30">
                      <div>
                        <div className="font-semibold text-foreground flex items-center gap-1.5">
                          <Package className="h-3.5 w-3.5 text-indigo-500" />
                          {item.product?.name || 'Unknown Product'}
                        </div>
                        <span className="text-[9px] font-mono text-muted-foreground uppercase block pl-5">{item.product?.sku}</span>
                        
                        {/* Conversion Audit Explicitly Shown */}
                        <div className="pl-5 mt-1.5 text-[9px] text-muted-foreground font-mono">
                          Quantity: {item.enteredQuantity} {item.enteredUnit} (Multiplier: {item.conversionFactor}) 
                          → Converted: {formatQuantity(item.convertedQuantity, 2)} {item.product?.baseUnit?.toLowerCase()} 
                          at {formatCurrency(item.pricePerBaseUnit)}/{item.product?.baseUnit?.toLowerCase()}
                        </div>
                      </div>
                      <div className="text-right shrink-0 font-bold font-mono">
                        {formatCurrency(item.calculatedAmount)}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="border-dashed border-2 border-border/80 bg-card/25 p-12 text-center rounded-xl flex flex-col items-center justify-center h-[280px]">
          <ClipboardList className="h-10 w-10 text-muted-foreground/50 mb-4" />
          <h3 className="font-semibold text-sm text-foreground mb-1">No Orders Found</h3>
          <p className="text-xs text-muted-foreground max-w-[280px]">
            You have not placed any orders yet. Navigate to the Catalog, add items, and proceed to checkout.
          </p>
        </Card>
      )}
    </div>
  );
}
