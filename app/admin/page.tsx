import * as React from 'react';
import { dbService } from '@/lib/db-service';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatCurrency, formatQuantity } from '@/lib/pricing';
import { SalesChart } from '@/components/analytics/sales-chart';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { DepletionAdvisor } from '@/components/analytics/depletion-advisor';
import {
  TrendingUp,
  Package,
  FileText,
  AlertTriangle,
  ArrowUpRight,
  ShoppingCart,
  Calendar,
  Sparkles
} from 'lucide-react';
import Link from 'next/link';

export const revalidate = 0;

export default async function AdminDashboardOverview() {
  const stats = await dbService.getDashboardStats();
  const products = await dbService.getProducts();
  const orders = await dbService.getOrders();

  // Find products that are low in stock
  const lowStockProducts = products
    .filter((p: any) => Number(p.stockQuantity) <= Number(p.lowStockLimit))
    .slice(0, 5);

  const getStatusBadge = (status: string) => {
    if (status === 'PENDING') return <Badge variant="warning">Pending</Badge>;
    if (status === 'PROCESSING') return <Badge variant="info">Processing</Badge>;
    if (status === 'SHIPPED') return <Badge className="bg-indigo-500/10 text-indigo-500 border-none">Shipped</Badge>;
    if (status === 'DELIVERED') return <Badge variant="success">Delivered</Badge>;
    return <Badge variant="destructive">Cancelled</Badge>;
  };

  // Run depletion forecasting calculation
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const activeOrders = orders.filter((o: any) => o.status !== 'CANCELLED' && new Date(o.createdAt) >= thirtyDaysAgo);

  const salesMap: Record<string, number> = {};
  activeOrders.forEach((order: any) => {
    order.items?.forEach((item: any) => {
      const prodId = item.productId;
      const convertedQty = Number(item.convertedQuantity);
      salesMap[prodId] = (salesMap[prodId] || 0) + convertedQty;
    });
  });

  const depletionData = products.map((p: any) => {
    const totalSold = salesMap[p.id] || 0;
    const dailySalesRate = Number((totalSold / 30).toFixed(6));
    const stock = Number(p.stockQuantity);
    
    let daysRemaining = Infinity;
    if (dailySalesRate > 0) {
      daysRemaining = Number((stock / dailySalesRate).toFixed(2));
    }
    
    let riskLevel: 'CRITICAL' | 'WARNING' | 'HEALTHY' | 'STABLE' = 'STABLE';
    if (dailySalesRate > 0) {
      if (daysRemaining < 7) {
        riskLevel = 'CRITICAL';
      } else if (daysRemaining < 15) {
        riskLevel = 'WARNING';
      } else {
        riskLevel = 'HEALTHY';
      }
    } else {
      if (stock <= Number(p.lowStockLimit)) {
        riskLevel = 'WARNING';
      } else {
        riskLevel = 'STABLE';
      }
    }

    const targetBuffer = Math.max(Number(p.lowStockLimit) * 1.5, dailySalesRate * 30);
    const suggestedRestock = stock < targetBuffer ? Number((targetBuffer - stock).toFixed(2)) : 0;

    return {
      id: p.id,
      name: p.name,
      sku: p.sku,
      baseUnit: p.baseUnit as 'G' | 'ML' | 'UNIT',
      stockQuantity: stock,
      lowStockLimit: Number(p.lowStockLimit),
      dailySalesRate,
      daysRemaining,
      suggestedRestock,
      riskLevel,
    };
  });

  return (
    <div className="space-y-8 text-left">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-border/60 pb-6">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Admin Overview</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Real-time analytics dashboard monitoring stock logs, quotation conversion percentages, and billing operations.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {dbService.isMockMode() && (
            <Badge variant="warning" className="px-3 py-1 flex items-center gap-1.5 animate-pulse">
              <Sparkles className="h-3 w-3" /> Running in Local Demo Mode
            </Badge>
          )}
        </div>
      </div>

      {/* Analytics Metric Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1: Total Revenue */}
        <Card className="border-border/80 bg-card/50">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Total Revenue</span>
            <TrendingUp className="h-4 w-4 text-indigo-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black font-mono">{formatCurrency(stats.totalRevenue)}</div>
            <p className="text-[10px] text-muted-foreground mt-1">Sum of completed & pending sales orders</p>
          </CardContent>
        </Card>

        {/* Metric 2: Total Unique Products */}
        <Card className="border-border/80 bg-card/50">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Active Products</span>
            <Package className="h-4 w-4 text-indigo-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black font-mono">{stats.totalProducts}</div>
            <p className="text-[10px] text-muted-foreground mt-1">Items tracked across G, mL, and UNIT bases</p>
          </CardContent>
        </Card>

        {/* Metric 3: Quotation stats */}
        <Card className="border-border/80 bg-card/50">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Quotation Accept Rate</span>
            <FileText className="h-4 w-4 text-indigo-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black font-mono">{stats.quotations.acceptRate}%</div>
            <p className="text-[10px] text-muted-foreground mt-1">
              {stats.quotations.total} quotes generated by sellers
            </p>
          </CardContent>
        </Card>

        {/* Metric 4: Low Stock Warnings */}
        <Card className={`border-border/80 bg-card/50 ${stats.lowStockCount > 0 ? 'border-rose-500/30 bg-rose-500/[0.02]' : ''}`}>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Low Stock Warnings</span>
            <AlertTriangle className={`h-4 w-4 ${stats.lowStockCount > 0 ? 'text-rose-500' : 'text-muted-foreground'}`} />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-black font-mono ${stats.lowStockCount > 0 ? 'text-rose-500' : ''}`}>
              {stats.lowStockCount}
            </div>
            <p className="text-[10px] text-muted-foreground mt-1">Items at or below critical warning thresholds</p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs Layout */}
      <Tabs defaultValue="ANALYTICS" className="w-full space-y-6">
        <TabsList className="bg-muted/40 p-1 border border-border/60">
          <TabsTrigger value="ANALYTICS" className="text-xs font-semibold">Sales Analytics</TabsTrigger>
          <TabsTrigger value="FORECASTING" className="text-xs font-semibold flex items-center gap-1.5">
            <TrendingUp className="h-3.5 w-3.5" /> Depletion & Smart Restock
          </TabsTrigger>
        </TabsList>

        <TabsContent value="ANALYTICS" className="space-y-6">
          <div className="grid grid-cols-12 gap-8">
            {/* Sales Trend Chart (col-span-8) */}
            <Card className="col-span-12 lg:col-span-8 border-border/80 bg-card/50">
              <CardHeader>
                <CardTitle className="text-sm font-bold uppercase tracking-wider text-muted-foreground flex justify-between items-center">
                  <span>Sales Revenue Trends</span>
                  <Badge variant="outline" className="text-[9px] font-mono">Last 7 Sessions</Badge>
                </CardTitle>
                <CardDescription className="text-xs">Visualizing cumulative value in INR generated from checkout orders.</CardDescription>
              </CardHeader>
              <CardContent className="pt-2">
                <SalesChart ordersList={stats.recentOrders} />
              </CardContent>
            </Card>

            {/* Low Inventory Status panel (col-span-4) */}
            <Card className="col-span-12 lg:col-span-4 border-border/80 bg-card/50">
              <CardHeader>
                <CardTitle className="text-sm font-bold uppercase tracking-wider text-rose-500 flex items-center gap-1.5">
                  <AlertTriangle className="h-4 w-4" /> Low Inventory Warnings
                </CardTitle>
                <CardDescription className="text-xs">Products requiring urgent stock restock.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {lowStockProducts.length > 0 ? (
                  lowStockProducts.map((p: any) => {
                    const stock = Number(p.stockQuantity);
                    const limit = Number(p.lowStockLimit);
                    const isOutOfStock = stock <= 0;

                    return (
                      <div key={p.id} className="text-xs space-y-1 border-b border-border/40 pb-3 last:border-0 last:pb-0">
                        <div className="flex justify-between items-start">
                          <span className="font-bold text-foreground truncate max-w-[150px]">{p.name}</span>
                          {isOutOfStock ? (
                            <Badge variant="destructive" className="text-[8px] py-0">Out</Badge>
                          ) : (
                            <Badge variant="warning" className="text-[8px] py-0">Low</Badge>
                          )}
                        </div>
                        <div className="flex justify-between items-center text-[10px] text-muted-foreground font-mono">
                          <span>SKU: {p.sku}</span>
                          <span className="font-bold text-foreground">
                            {stock} / {limit} {p.baseUnit}
                          </span>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="py-12 text-center text-xs text-muted-foreground">
                    All inventory quantities are healthy. No warnings active.
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Recent Orders List */}
          <Card className="border-border/80 bg-card/50">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Recent Sales Activity</CardTitle>
                <CardDescription className="text-xs">Latest checkout orders placed by sellers.</CardDescription>
              </div>
              <Link href="/admin/transactions" className="text-xs text-indigo-500 hover:text-indigo-600 font-semibold flex items-center gap-1">
                View All <ArrowUpRight className="h-3 w-3" />
              </Link>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead className="bg-muted/30 border-b border-border/80 text-[10px] uppercase font-bold text-muted-foreground">
                    <tr>
                      <th className="p-3">Order ID</th>
                      <th className="p-3">Client</th>
                      <th className="p-3">Date</th>
                      <th className="p-3">Items</th>
                      <th className="p-3">Revenue</th>
                      <th className="p-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {stats.recentOrders.length > 0 ? (
                      stats.recentOrders.map((order: any) => (
                        <tr key={order.id} className="hover:bg-muted/10 transition">
                          <td className="p-3 font-mono font-semibold text-indigo-500">
                            #{order.id.slice(0, 8).toUpperCase()}
                          </td>
                          <td className="p-3">
                            <div className="font-semibold">{order.clientName}</div>
                            <div className="text-[10px] text-muted-foreground">{order.clientEmail}</div>
                          </td>
                          <td className="p-3 text-muted-foreground">
                            {new Date(order.createdAt).toLocaleDateString()}
                          </td>
                          <td className="p-3 text-center font-semibold">{order.items?.length || 0}</td>
                          <td className="p-3 font-bold font-mono">{formatCurrency(order.totalAmount)}</td>
                          <td className="p-3">{getStatusBadge(order.status)}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={6} className="p-8 text-center text-muted-foreground">
                          No sales activity recorded.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="FORECASTING" className="pt-2">
          <DepletionAdvisor depletionData={depletionData} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
