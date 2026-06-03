'use client';

import * as React from 'react';
import { useToast } from '@/hooks/use-toast';
import { adjustStockAction } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { formatQuantity, formatCurrency } from '@/lib/pricing';
import { History, ClipboardCheck, ArrowUpRight, ArrowDownRight, RefreshCw, Scale, Droplet, Layers, HelpCircle, Loader2 } from 'lucide-react';

interface Product {
  id: string;
  name: string;
  sku: string;
  baseUnit: 'G' | 'ML' | 'UNIT';
  stockQuantity: number;
  lowStockLimit: number;
}

interface InventoryLog {
  id: string;
  productId: string;
  userId: string;
  changeQuantity: number;
  type: 'STOCK_IN' | 'STOCK_OUT' | 'ADJUSTMENT' | 'SALE';
  notes?: string;
  createdAt: string;
  product: { name: string; sku: string; baseUnit: string };
  user: { name: string; email: string };
}

interface InventoryDashboardProps {
  products: Product[];
  initialLogs: InventoryLog[];
}

export function InventoryDashboard({ products, initialLogs }: InventoryDashboardProps) {
  const { toast } = useToast();
  const [logs, setLogs] = React.useState<InventoryLog[]>(initialLogs);
  const [isAdjustOpen, setIsAdjustOpen] = React.useState(false);
  const [activeProduct, setActiveProduct] = React.useState<Product | null>(null);
  const [isPending, setIsPending] = React.useState(false);

  // Form states
  const [adjustType, setAdjustType] = React.useState<'STOCK_IN' | 'STOCK_OUT' | 'ADJUSTMENT'>('STOCK_IN');
  const [adjustQty, setAdjustQty] = React.useState(0);
  const [adjustNotes, setAdjustNotes] = React.useState('');

  const openAdjustmentModal = (product: Product) => {
    setActiveProduct(product);
    setAdjustType('STOCK_IN');
    setAdjustQty(0);
    setAdjustNotes('');
    setIsAdjustOpen(true);
  };

  const handleAdjustStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProduct || adjustQty <= 0 || isNaN(adjustQty)) {
      toast({
        title: 'Validation Error',
        description: 'Please specify a positive numeric quantity to adjust.',
        variant: 'destructive',
      });
      return;
    }

    setIsPending(true);
    try {
      // For STOCK_OUT, we make the quantity change negative
      const quantityModifier = adjustType === 'STOCK_OUT' ? -adjustQty : adjustQty;

      const result = await adjustStockAction(
        activeProduct.id,
        quantityModifier,
        adjustType,
        adjustNotes || `Manual adjustment type: ${adjustType}`
      );

      if (result.success) {
        toast({
          title: 'Stock Adjusted',
          description: `Stock level for "${activeProduct.name}" updated successfully.`,
          variant: 'success',
        });
        setIsAdjustOpen(false);
        // Reload page to revalidate caching and update layouts
        window.location.reload();
      } else {
        toast({
          title: 'Adjustment Failed',
          description: result.error || 'Server error occurred.',
          variant: 'destructive',
        });
      }
    } catch (err: any) {
      toast({
        title: 'Error',
        description: err.message || 'An unexpected error occurred.',
        variant: 'destructive',
      });
    } finally {
      setIsPending(false);
    }
  };

  const getLogBadge = (type: string) => {
    if (type === 'STOCK_IN') return <Badge variant="success">Stock In</Badge>;
    if (type === 'STOCK_OUT') return <Badge variant="warning">Stock Out</Badge>;
    if (type === 'ADJUSTMENT') return <Badge variant="info">Adjustment</Badge>;
    return <Badge className="bg-indigo-500/10 text-indigo-500 border-none hover:bg-indigo-500/15">Order Sale</Badge>;
  };

  return (
    <div className="space-y-6">
      <Tabs defaultValue="STOCK">
        <TabsList className="mb-4">
          <TabsTrigger value="STOCK" className="flex items-center gap-1.5">
            <ClipboardCheck className="h-4 w-4" /> Current Stock Levels
          </TabsTrigger>
          <TabsTrigger value="LOGS" className="flex items-center gap-1.5">
            <History className="h-4 w-4" /> Audit Log History
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Current Stock Levels */}
        <TabsContent value="STOCK">
          <Card className="border-border bg-card/60 backdrop-blur-md overflow-hidden">
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm text-foreground">
                  <thead className="bg-muted/40 border-b border-border/80 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    <tr>
                      <th className="p-4">SKU</th>
                      <th className="p-4">Product Name</th>
                      <th className="p-4">Unit Type</th>
                      <th className="p-4">Stock Limit</th>
                      <th className="p-4">Current Stock</th>
                      <th className="p-4 text-right">Stock Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {products.length > 0 ? (
                      products.map((p) => {
                        const isLow = Number(p.stockQuantity) <= Number(p.lowStockLimit);
                        return (
                          <tr key={p.id} className="hover:bg-muted/10 transition duration-150">
                            <td className="p-4 font-mono font-semibold text-xs text-indigo-500">{p.sku}</td>
                            <td className="p-4 font-semibold text-foreground">{p.name}</td>
                            <td className="p-4">
                              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                {p.baseUnit === 'G' && <><Scale className="h-3.5 w-3.5" /> Weight (g)</>}
                                {p.baseUnit === 'ML' && <><Droplet className="h-3.5 w-3.5" /> Volume (mL)</>}
                                {p.baseUnit === 'UNIT' && <><Layers className="h-3.5 w-3.5" /> Count (units)</>}
                              </span>
                            </td>
                            <td className="p-4 font-mono text-muted-foreground font-semibold">
                              {formatQuantity(p.lowStockLimit, 0)} {p.baseUnit.toLowerCase()}
                            </td>
                            <td className="p-4 font-mono">
                              <div className="flex items-center gap-2">
                                <span className={isLow ? 'text-rose-500 font-bold' : 'font-semibold text-foreground'}>
                                  {formatQuantity(p.stockQuantity, 1)} {p.baseUnit.toLowerCase()}
                                </span>
                                {isLow && (
                                  <Badge variant="warning" className="px-1 text-[8px] animate-pulse">Low</Badge>
                                )}
                              </div>
                            </td>
                            <td className="p-4 text-right">
                              <Button
                                onClick={() => openAdjustmentModal(p)}
                                size="sm"
                                variant="outline"
                                className="h-8 text-xs font-semibold hover:bg-indigo-500 hover:text-white cursor-pointer"
                              >
                                Adjust Stock
                              </Button>
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={6} className="p-8 text-center text-muted-foreground">
                          No products found to manage stock.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 2: Historical Audit Logs */}
        <TabsContent value="LOGS">
          <Card className="border-border bg-card/60 backdrop-blur-md overflow-hidden">
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm text-foreground">
                  <thead className="bg-muted/40 border-b border-border/80 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    <tr>
                      <th className="p-4">Date/Time</th>
                      <th className="p-4">Product Name</th>
                      <th className="p-4">Action</th>
                      <th className="p-4">Change Qty</th>
                      <th className="p-4">Operator</th>
                      <th className="p-4">Adjustment Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {logs.length > 0 ? (
                      logs.map((log) => {
                        const changeVal = Number(log.changeQuantity);
                        const isPositive = changeVal > 0;
                        return (
                          <tr key={log.id} className="hover:bg-muted/10 transition duration-150 text-xs">
                            <td className="p-4 text-muted-foreground font-semibold">
                              {new Date(log.createdAt).toLocaleString()}
                            </td>
                            <td className="p-4">
                              <div className="font-semibold text-foreground">{log.product?.name || 'Unknown'}</div>
                              <div className="text-[10px] font-mono text-muted-foreground">{log.product?.sku}</div>
                            </td>
                            <td className="p-4">{getLogBadge(log.type)}</td>
                            <td className="p-4 font-mono font-bold">
                              {isPositive ? (
                                <span className="text-emerald-500 flex items-center gap-0.5">
                                  <ArrowUpRight className="h-3 w-3" /> +{formatQuantity(changeVal, 1)} {log.product?.baseUnit?.toLowerCase()}
                                </span>
                              ) : (
                                <span className="text-rose-500 flex items-center gap-0.5">
                                  <ArrowDownRight className="h-3 w-3" /> {formatQuantity(changeVal, 1)} {log.product?.baseUnit?.toLowerCase()}
                                </span>
                              )}
                            </td>
                            <td className="p-4">
                              <div className="font-semibold">{log.user?.name || 'System Seeder'}</div>
                              <div className="text-[9px] text-muted-foreground">{log.user?.email || 'system'}</div>
                            </td>
                            <td className="p-4 text-muted-foreground max-w-[200px] truncate" title={log.notes}>
                              {log.notes || 'No notes left.'}
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={6} className="p-8 text-center text-muted-foreground">
                          No audit log records tracked yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Adjust Stock Dialog */}
      <Dialog open={isAdjustOpen} onOpenChange={setIsAdjustOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-left font-bold text-lg">Adjust Stock Levels</DialogTitle>
            <DialogDescription className="text-left text-xs">
              Increase or decrease stock quantity for "<strong>{activeProduct?.name}</strong>".
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAdjustStock}>
            <div className="space-y-4 my-4 text-left text-xs">
              {/* Product SKU Label */}
              <div className="grid grid-cols-2 gap-2 text-xs bg-muted/40 p-2.5 rounded border border-border/40 font-mono">
                <div>
                  <span className="text-muted-foreground block text-[9px] uppercase font-bold">Product SKU</span>
                  <span className="font-bold">{activeProduct?.sku}</span>
                </div>
                <div className="text-right">
                  <span className="text-muted-foreground block text-[9px] uppercase font-bold">Current Stock</span>
                  <span className="font-bold">
                    {activeProduct ? formatQuantity(activeProduct.stockQuantity, 1) : 0} {activeProduct?.baseUnit.toLowerCase()}
                  </span>
                </div>
              </div>

              {/* Action type */}
              <div className="space-y-1">
                <label className="font-bold text-muted-foreground uppercase tracking-wider block">Adjustment Type</label>
                <select
                  value={adjustType}
                  onChange={(e) => setAdjustType(e.target.value as any)}
                  className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm transition-colors focus:outline-none"
                >
                  <option value="STOCK_IN">Stock In / Restock (Positive change)</option>
                  <option value="STOCK_OUT">Stock Out / Deduction (Negative change)</option>
                  <option value="ADJUSTMENT">Adjustment (Specific correction)</option>
                </select>
              </div>

              {/* Quantity */}
              <div className="space-y-1">
                <label className="font-bold text-muted-foreground uppercase tracking-wider block">
                  Change Quantity (in {activeProduct?.baseUnit.toLowerCase()}) *
                </label>
                <Input
                  type="number"
                  step="any"
                  min="0.0001"
                  value={adjustQty}
                  onChange={(e) => setAdjustQty(parseFloat(e.target.value))}
                  required
                />
              </div>

              {/* Notes */}
              <div className="space-y-1">
                <label className="font-bold text-muted-foreground uppercase tracking-wider block">Reason / Notes *</label>
                <Input
                  value={adjustNotes}
                  onChange={(e) => setAdjustNotes(e.target.value)}
                  required
                  placeholder="e.g. Damage deduction, monthly restock..."
                />
              </div>
            </div>

            <DialogFooter className="border-t border-border/40 pt-4 flex gap-2">
              <Button type="submit" disabled={isPending} className="bg-primary text-white cursor-pointer">
                {isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Submit Adjustment
              </Button>
              <Button type="button" variant="ghost" onClick={() => setIsAdjustOpen(false)} className="cursor-pointer">Cancel</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
