'use client';

import * as React from 'react';
import { useToast } from '@/hooks/use-toast';
import { bulkRestockAction } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatQuantity } from '@/lib/pricing';
import { 
  AlertTriangle, 
  CheckCircle, 
  HelpCircle, 
  TrendingDown, 
  Package, 
  RotateCw, 
  ArrowUpRight, 
  Scale, 
  Droplet, 
  Layers, 
  Loader2 
} from 'lucide-react';

interface DepletionItem {
  id: string;
  name: string;
  sku: string;
  baseUnit: 'G' | 'ML' | 'UNIT';
  stockQuantity: number;
  lowStockLimit: number;
  dailySalesRate: number;
  daysRemaining: number;
  suggestedRestock: number;
  riskLevel: 'CRITICAL' | 'WARNING' | 'HEALTHY' | 'STABLE';
}

interface DepletionAdvisorProps {
  depletionData: DepletionItem[];
}

export function DepletionAdvisor({ depletionData }: DepletionAdvisorProps) {
  const { toast } = useToast();
  const [selectedIds, setSelectedIds] = React.useState<Set<string>>(new Set());
  const [restockQuantities, setRestockQuantities] = React.useState<Record<string, number>>({});
  const [isPending, setIsPending] = React.useState(false);

  // Initialize recommended restock quantities
  React.useEffect(() => {
    const initialQtys: Record<string, number> = {};
    depletionData.forEach((item) => {
      if (item.suggestedRestock > 0) {
        initialQtys[item.id] = item.suggestedRestock;
      }
    });
    setRestockQuantities(initialQtys);

    // Auto-select items at CRITICAL or WARNING risk that have recommended restocks
    const autoSelects = new Set<string>();
    depletionData.forEach((item) => {
      if ((item.riskLevel === 'CRITICAL' || item.riskLevel === 'WARNING') && item.suggestedRestock > 0) {
        autoSelects.add(item.id);
      }
    });
    setSelectedIds(autoSelects);
  }, [depletionData]);

  // Compute metrics summary
  const summary = React.useMemo(() => {
    let criticalCount = 0;
    let warningCount = 0;
    let healthyCount = 0;
    let stableCount = 0;

    depletionData.forEach((item) => {
      if (item.riskLevel === 'CRITICAL') criticalCount++;
      else if (item.riskLevel === 'WARNING') warningCount++;
      else if (item.riskLevel === 'HEALTHY') healthyCount++;
      else stableCount++;
    });

    return { criticalCount, warningCount, healthyCount, stableCount };
  }, [depletionData]);

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleToggleSelectAll = () => {
    const restockableItems = depletionData.filter((item) => (restockQuantities[item.id] || 0) > 0);
    if (selectedIds.size === restockableItems.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(restockableItems.map((item) => item.id)));
    }
  };

  const handleQtyChange = (id: string, val: number) => {
    setRestockQuantities((prev) => ({
      ...prev,
      [id]: isNaN(val) || val < 0 ? 0 : val,
    }));
  };

  const handleBulkRestock = async () => {
    if (selectedIds.size === 0) {
      toast({
        title: 'Selection required',
        description: 'Select at least one product to perform a restock adjustment.',
        variant: 'warning',
      });
      return;
    }

    const restockItems = Array.from(selectedIds).map((id) => {
      const item = depletionData.find((p) => p.id === id)!;
      const qty = restockQuantities[id] || 0;
      return {
        productId: id,
        changeQuantity: qty,
        notes: `AI-Recommended smart restocking campaign to secure 30-day inventory buffers.`,
      };
    }).filter(item => item.changeQuantity > 0);

    if (restockItems.length === 0) {
      toast({
        title: 'Invalid quantities',
        description: 'All selected products must have a restocking quantity greater than 0.',
        variant: 'destructive',
      });
      return;
    }

    setIsPending(true);
    try {
      const result = await bulkRestockAction(restockItems);
      if (result.success) {
        toast({
          title: 'Restock Action Success',
          description: `Successfully replenished stock for ${restockItems.length} products.`,
          variant: 'success',
        });
        // Clear selection
        setSelectedIds(new Set());
        // Reload page to reflect updated inventories
        window.location.reload();
      } else {
        toast({
          title: 'Restock Action Failed',
          description: result.error || 'Server error occurred.',
          variant: 'destructive',
        });
      }
    } catch (e: any) {
      toast({
        title: 'Error',
        description: e.message || 'An unexpected error occurred.',
        variant: 'destructive',
      });
    } finally {
      setIsPending(false);
    }
  };

  const getRiskBadge = (level: string, days: number) => {
    if (level === 'CRITICAL') {
      return (
        <Badge variant="destructive" className="animate-pulse">
          Critical (&lt; {days} days)
        </Badge>
      );
    }
    if (level === 'WARNING') {
      return (
        <Badge variant="warning">
          Warning ({days === Infinity ? 'Low Stock' : `${days} days`})
        </Badge>
      );
    }
    if (level === 'HEALTHY') {
      return (
        <Badge variant="success">
          Healthy ({days} days)
        </Badge>
      );
    }
    return <Badge variant="secondary">Stable (No sales)</Badge>;
  };

  return (
    <div className="space-y-6 text-left">
      {/* Depletion Risk summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Critical Risk */}
        <Card className={`border-border/80 bg-card/50 ${summary.criticalCount > 0 ? 'border-rose-500/30 bg-rose-500/[0.02]' : ''}`}>
          <CardContent className="p-4 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider block">Critical Risk</span>
              <div className="text-2xl font-black font-mono text-rose-500">{summary.criticalCount}</div>
              <span className="text-[9px] text-muted-foreground">Running out in &lt; 7 days</span>
            </div>
            <AlertTriangle className={`h-8 w-8 ${summary.criticalCount > 0 ? 'text-rose-500 animate-bounce' : 'text-muted-foreground/30'}`} />
          </CardContent>
        </Card>

        {/* Card 2: Warning Alerts */}
        <Card className={`border-border/80 bg-card/50 ${summary.warningCount > 0 ? 'border-amber-500/30 bg-amber-500/[0.02]' : ''}`}>
          <CardContent className="p-4 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider block">Warning Level</span>
              <div className="text-2xl font-black font-mono text-amber-500">{summary.warningCount}</div>
              <span className="text-[9px] text-muted-foreground">Running out in &lt; 15 days</span>
            </div>
            <TrendingDown className="h-8 w-8 text-amber-500/60" />
          </CardContent>
        </Card>

        {/* Card 3: Healthy Stock */}
        <Card className="border-border/80 bg-card/50">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider block">Healthy Buffer</span>
              <div className="text-2xl font-black font-mono text-emerald-500">{summary.healthyCount}</div>
              <span className="text-[9px] text-muted-foreground">Sufficient for 15+ days</span>
            </div>
            <CheckCircle className="h-8 w-8 text-emerald-500/60" />
          </CardContent>
        </Card>

        {/* Card 4: Stable/Inactive Items */}
        <Card className="border-border/80 bg-card/50">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider block">Stable Items</span>
              <div className="text-2xl font-black font-mono text-muted-foreground">{summary.stableCount}</div>
              <span className="text-[9px] text-muted-foreground">No recent sales volume</span>
            </div>
            <Package className="h-8 w-8 text-muted-foreground/30" />
          </CardContent>
        </Card>
      </div>

      {/* Depletion Forecast details */}
      <Card className="border-border bg-card/60 backdrop-blur-md overflow-hidden">
        <CardHeader className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 border-b border-border/60">
          <div>
            <CardTitle className="text-md font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <TrendingDown className="h-4 w-4 text-indigo-500" /> Stock Depletion Forecasting
            </CardTitle>
            <CardDescription className="text-xs">
              Mathematical modeling analyzing daily sales velocities (over a 30-day window) and calculating remaining shelf-life days.
            </CardDescription>
          </div>

          <Button
            onClick={handleBulkRestock}
            disabled={isPending || selectedIds.size === 0}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs h-9 cursor-pointer shrink-0"
          >
            {isPending ? (
              <>
                <Loader2 className="h-3 w-3 mr-1.5 animate-spin" /> Processing Restocks...
              </>
            ) : (
              <>
                <ArrowUpRight className="h-3.5 w-3.5 mr-1.5" /> Execute Selected ({selectedIds.size})
              </>
            )}
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="bg-muted/40 border-b border-border/80 text-xs font-bold uppercase tracking-wider text-muted-foreground select-none">
                <tr>
                  <th className="p-4 w-12 text-center">
                    <input
                      type="checkbox"
                      checked={
                        depletionData.filter((item) => (restockQuantities[item.id] || 0) > 0).length > 0 &&
                        selectedIds.size === depletionData.filter((item) => (restockQuantities[item.id] || 0) > 0).length
                      }
                      onChange={handleToggleSelectAll}
                      className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                    />
                  </th>
                  <th className="p-4">SKU / Product</th>
                  <th className="p-4">Current Stock</th>
                  <th className="p-4">Daily Sales Velocity</th>
                  <th className="p-4">Days Remaining</th>
                  <th className="p-4">Risk Status</th>
                  <th className="p-4 text-right">Replenishment Advisor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60 text-xs">
                {depletionData.map((item) => {
                  const isSelected = selectedIds.has(item.id);
                  const isRestockable = (restockQuantities[item.id] || 0) > 0;

                  return (
                    <tr 
                      key={item.id} 
                      className={`hover:bg-muted/10 transition-colors ${
                        item.riskLevel === 'CRITICAL' ? 'bg-rose-500/[0.01]' : ''
                      }`}
                    >
                      <td className="p-4 text-center">
                        <input
                          type="checkbox"
                          disabled={!isRestockable}
                          checked={isSelected}
                          onChange={() => handleToggleSelect(item.id)}
                          className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                        />
                      </td>
                      <td className="p-4">
                        <div className="font-semibold text-foreground">{item.name}</div>
                        <div className="text-[10px] font-mono text-muted-foreground uppercase">{item.sku}</div>
                      </td>
                      <td className="p-4 font-mono font-semibold">
                        {formatQuantity(item.stockQuantity, 1)} {item.baseUnit.toLowerCase()}
                      </td>
                      <td className="p-4 font-mono">
                        <span className="text-muted-foreground font-semibold">
                          {formatQuantity(item.dailySalesRate, 3)}
                        </span>
                        <span className="text-[10px] text-muted-foreground">/{item.baseUnit.toLowerCase()} day</span>
                      </td>
                      <td className="p-4 font-mono font-bold">
                        {item.daysRemaining === Infinity ? (
                          <span className="text-muted-foreground font-semibold">∞</span>
                        ) : (
                          <span className={item.daysRemaining < 7 ? 'text-rose-500' : item.daysRemaining < 15 ? 'text-amber-500' : 'text-emerald-500'}>
                            {item.daysRemaining} days
                          </span>
                        )}
                      </td>
                      <td className="p-4">
                        {getRiskBadge(item.riskLevel, item.daysRemaining)}
                      </td>
                      <td className="p-4 text-right">
                        {isRestockable ? (
                          <div className="flex items-center justify-end gap-1.5">
                            <span className="text-[10px] text-indigo-500 font-semibold block sm:inline">Recommended:</span>
                            <div className="relative w-28">
                              <Input
                                type="number"
                                step="any"
                                value={restockQuantities[item.id] || 0}
                                onChange={(e) => handleQtyChange(item.id, parseFloat(e.target.value))}
                                className="h-7 pr-7 text-right font-mono font-semibold text-xs border-indigo-500/30 focus-visible:ring-indigo-500"
                              />
                              <span className="absolute right-2 top-1.5 text-[9px] text-muted-foreground select-none uppercase font-mono">
                                {item.baseUnit.toLowerCase()}
                              </span>
                            </div>
                          </div>
                        ) : (
                          <span className="text-[10px] text-emerald-500 font-semibold flex items-center justify-end gap-1 font-mono">
                            <CheckCircle className="h-3.5 w-3.5" /> Optimal Levels
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
