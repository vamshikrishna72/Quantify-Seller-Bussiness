'use client';

import * as React from 'react';
import { useToast } from '@/hooks/use-toast';
import { updateQuotationStatusAction, updateOrderStatusAction } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { formatCurrency, formatQuantity } from '@/lib/pricing';
import { ClipboardList, FileText, Eye, Calendar, User, Mail, DollarSign, RefreshCw, AlertCircle, CheckCircle, ShoppingBag, Loader2 } from 'lucide-react';

interface ProductInfo {
  name: string;
  sku: string;
  baseUnit: string;
}

interface Item {
  id: string;
  productId: string;
  enteredQuantity: number;
  enteredUnit: string;
  conversionFactor: number;
  convertedQuantity: number;
  pricePerBaseUnit: number;
  calculatedAmount: number;
  product: ProductInfo;
}

interface UserInfo {
  name: string;
  email: string;
}

interface Quotation {
  id: string;
  userId: string;
  clientName: string;
  clientEmail: string;
  status: 'DRAFT' | 'SENT' | 'ACCEPTED' | 'REJECTED' | 'EXPIRED' | 'CONVERTED_TO_ORDER';
  totalAmount: number;
  createdAt: string;
  user: UserInfo;
  items: Item[];
}

interface Order {
  id: string;
  userId: string;
  clientName: string;
  clientEmail: string;
  status: 'PENDING' | 'PROCESSING' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';
  totalAmount: number;
  createdAt: string;
  user: UserInfo;
  items: Item[];
}

interface TransactionsManagerProps {
  initialQuotations: Quotation[];
  initialOrders: Order[];
}

export function TransactionsManager({ initialQuotations, initialOrders }: TransactionsManagerProps) {
  const { toast } = useToast();
  const [quotations, setQuotations] = React.useState<Quotation[]>(initialQuotations);
  const [orders, setOrders] = React.useState<Order[]>(initialOrders);
  const [isPending, setIsPending] = React.useState(false);

  // Sync state with revalidated server props
  React.useEffect(() => {
    setQuotations(initialQuotations);
    setOrders(initialOrders);
  }, [initialQuotations, initialOrders]);

  // Dialog selected records
  const [selectedOrder, setSelectedOrder] = React.useState<Order | null>(null);
  const [isOrderOpen, setIsOrderOpen] = React.useState(false);
  const [selectedQuotation, setSelectedQuotation] = React.useState<Quotation | null>(null);
  const [isQuotationOpen, setIsQuotationOpen] = React.useState(false);

  // Form states
  const [tempOrderStatus, setTempOrderStatus] = React.useState<'PENDING' | 'PROCESSING' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED'>('PENDING');

  React.useEffect(() => {
    if (selectedOrder) {
      setTempOrderStatus(selectedOrder.status);
    }
  }, [selectedOrder]);

  const viewOrder = (order: Order) => {
    setSelectedOrder(order);
    setIsOrderOpen(true);
  };

  const viewQuotation = (q: Quotation) => {
    setSelectedQuotation(q);
    setIsQuotationOpen(true);
  };

  const handleUpdateOrderStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;

    setIsPending(true);
    try {
      const result = await updateOrderStatusAction(selectedOrder.id, tempOrderStatus);
      if (result.success) {
        setOrders((prev) =>
          prev.map((o) => (o.id === selectedOrder.id ? { ...o, status: tempOrderStatus } : o))
        );
        setIsOrderOpen(false);
        toast({
          title: 'Order Updated',
          description: `Order status set to ${tempOrderStatus} successfully.`,
          variant: 'success',
        });
        window.location.reload();
      } else {
        toast({
          title: 'Update Failed',
          description: result.error || 'Failed to update order status.',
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

  const handleUpdateQuotationStatus = async (id: string, status: any) => {
    setIsPending(true);
    try {
      const result = await updateQuotationStatusAction(id, status);
      if (result.success) {
        setQuotations((prev) => prev.map((q) => (q.id === id ? { ...q, status } : q)));
        if (selectedQuotation?.id === id) {
          setSelectedQuotation((prev) => (prev ? { ...prev, status } : null));
        }
        toast({
          title: 'Quotation Updated',
          description: `Quotation status set to ${status}.`,
          variant: 'success',
        });
      } else {
        toast({
          title: 'Update Failed',
          description: result.error || 'Failed to update status.',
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

  const getOrderStatusBadge = (status: string) => {
    if (status === 'PENDING') return <Badge variant="warning">Pending</Badge>;
    if (status === 'PROCESSING') return <Badge variant="info">Processing</Badge>;
    if (status === 'SHIPPED') return <Badge className="bg-indigo-500/10 text-indigo-500 border-none">Shipped</Badge>;
    if (status === 'DELIVERED') return <Badge variant="success">Delivered</Badge>;
    return <Badge variant="destructive">Cancelled</Badge>;
  };

  const getQuotationStatusBadge = (status: string) => {
    if (status === 'DRAFT') return <Badge variant="secondary">Draft</Badge>;
    if (status === 'SENT') return <Badge variant="info">Sent</Badge>;
    if (status === 'ACCEPTED') return <Badge variant="success">Accepted</Badge>;
    if (status === 'REJECTED') return <Badge variant="destructive">Rejected</Badge>;
    if (status === 'EXPIRED') return <Badge variant="outline">Expired</Badge>;
    return <Badge className="bg-indigo-500/10 text-indigo-500 border-none">Converted Order</Badge>;
  };

  return (
    <div className="space-y-6">
      <Tabs defaultValue="ORDERS">
        <TabsList className="mb-4">
          <TabsTrigger value="ORDERS" className="flex items-center gap-1.5">
            <ClipboardList className="h-4 w-4" /> Seller Orders
          </TabsTrigger>
          <TabsTrigger value="QUOTES" className="flex items-center gap-1.5">
            <FileText className="h-4 w-4" /> Seller Quotations
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: Seller Orders Management */}
        <TabsContent value="ORDERS">
          <Card className="border-border bg-card/60 backdrop-blur-md overflow-hidden">
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm text-foreground">
                  <thead className="bg-muted/40 border-b border-border/80 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    <tr>
                      <th className="p-4">Order ID</th>
                      <th className="p-4">Seller Operator</th>
                      <th className="p-4">Client Contact</th>
                      <th className="p-4">Placement Date</th>
                      <th className="p-4">Revenue</th>
                      <th className="p-4">Fulfillment</th>
                      <th className="p-4 text-right">Fulfillment Edit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {orders.length > 0 ? (
                      orders.map((o) => (
                        <tr key={o.id} className="hover:bg-muted/10 transition duration-150">
                          <td className="p-4 font-mono font-semibold text-xs text-indigo-500">
                            #{o.id.slice(0, 8).toUpperCase()}
                          </td>
                          <td className="p-4">
                            <div className="font-semibold">{o.user?.name || 'Seeder'}</div>
                            <div className="text-[10px] text-muted-foreground">{o.user?.email}</div>
                          </td>
                          <td className="p-4">
                            <div className="font-semibold">{o.clientName}</div>
                            <div className="text-xs text-muted-foreground">{o.clientEmail}</div>
                          </td>
                          <td className="p-4 text-muted-foreground">
                            {new Date(o.createdAt).toLocaleDateString()}
                          </td>
                          <td className="p-4 font-bold font-mono">{formatCurrency(o.totalAmount)}</td>
                          <td className="p-4">{getOrderStatusBadge(o.status)}</td>
                          <td className="p-4 text-right">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => viewOrder(o)}
                              className="rounded-full w-8 h-8 text-muted-foreground hover:text-foreground cursor-pointer"
                              title="Audit Order & Update Status"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={7} className="p-8 text-center text-muted-foreground">
                          No sales orders placed yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 2: Seller Quotations Management */}
        <TabsContent value="QUOTES">
          <Card className="border-border bg-card/60 backdrop-blur-md overflow-hidden">
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm text-foreground">
                  <thead className="bg-muted/40 border-b border-border/80 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    <tr>
                      <th className="p-4">Quotation ID</th>
                      <th className="p-4">Seller Operator</th>
                      <th className="p-4">Client Contact</th>
                      <th className="p-4">Creation Date</th>
                      <th className="p-4">Quoted Total</th>
                      <th className="p-4">Status</th>
                      <th className="p-4 text-right">Audit Detail</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {quotations.length > 0 ? (
                      quotations.map((q) => (
                        <tr key={q.id} className="hover:bg-muted/10 transition duration-150">
                          <td className="p-4 font-mono font-semibold text-xs text-indigo-500">
                            #{q.id.slice(0, 8).toUpperCase()}
                          </td>
                          <td className="p-4">
                            <div className="font-semibold">{q.user?.name || 'Seeder'}</div>
                            <div className="text-[10px] text-muted-foreground">{q.user?.email}</div>
                          </td>
                          <td className="p-4">
                            <div className="font-semibold">{q.clientName}</div>
                            <div className="text-xs text-muted-foreground">{q.clientEmail}</div>
                          </td>
                          <td className="p-4 text-muted-foreground">
                            {new Date(q.createdAt).toLocaleDateString()}
                          </td>
                          <td className="p-4 font-bold font-mono">{formatCurrency(q.totalAmount)}</td>
                          <td className="p-4">{getQuotationStatusBadge(q.status)}</td>
                          <td className="p-4 text-right">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => viewQuotation(q)}
                              className="rounded-full w-8 h-8 text-muted-foreground hover:text-foreground cursor-pointer"
                              title="Audit Quotation & Edit Status"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={7} className="p-8 text-center text-muted-foreground">
                          No quotations drafted yet.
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

      {/* DIALOG A: Order Detail & Status Transition */}
      <Dialog open={isOrderOpen} onOpenChange={setIsOrderOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader className="border-b border-border pb-3">
            <div className="flex justify-between items-center pr-6">
              <DialogTitle className="text-lg font-bold flex items-center gap-2">
                <ShoppingBag className="h-5 w-5 text-indigo-500" /> Order Fulfillment
              </DialogTitle>
              {selectedOrder && getOrderStatusBadge(selectedOrder.status)}
            </div>
            <DialogDescription className="text-left text-xs font-mono">
              Order ID: #{selectedOrder?.id.toUpperCase()}
            </DialogDescription>
          </DialogHeader>

          {selectedOrder && (
            <div className="space-y-6 my-4 text-xs">
              {/* Info grid */}
              <div className="grid grid-cols-2 gap-4 text-xs bg-muted/40 p-3.5 rounded-lg border border-border/40 text-left">
                <div className="space-y-1">
                  <span className="text-muted-foreground block text-[9px] uppercase font-bold tracking-wider">Client Contact</span>
                  <div className="font-semibold text-foreground">{selectedOrder.clientName}</div>
                  <div className="text-muted-foreground">{selectedOrder.clientEmail}</div>
                </div>
                <div className="space-y-1 text-right">
                  <span className="text-muted-foreground block text-[9px] uppercase font-bold tracking-wider">Sales Agent</span>
                  <div className="font-semibold text-foreground">{selectedOrder.user?.name || 'System Seeder'}</div>
                  <div className="text-muted-foreground">{selectedOrder.user?.email || 'system@platform.com'}</div>
                </div>
              </div>

              {/* Order items lists with conversion trace visibility */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider text-left">Conversion Audit Logs</h4>
                <div className="border border-border/80 rounded-lg overflow-hidden divide-y divide-border/60">
                  {selectedOrder.items.map((item) => (
                    <div key={item.id} className="p-3 flex justify-between items-start text-left bg-card">
                      <div className="space-y-1">
                        <div className="font-semibold text-foreground">{item.product?.name || 'Unknown Item'}</div>
                        <div className="text-[10px] font-mono text-muted-foreground">{item.product?.sku}</div>
                        
                        {/* Internal unit conversion tracing */}
                        <div className="text-[10px] text-muted-foreground font-mono bg-background/50 border border-border/40 p-2 rounded mt-2">
                          <span className="font-bold text-indigo-500">Unit Conversion Audit:</span>
                          <br />
                          Entered Quantity: {item.enteredQuantity} {item.enteredUnit} (Conversion Factor: {item.conversionFactor})
                          <br />
                          Converted Internal Quantity: {formatQuantity(item.convertedQuantity, 2)} {item.product?.baseUnit?.toLowerCase()}
                          <br />
                          Pricing Arithmetic: {formatQuantity(item.convertedQuantity, 2)} {item.product?.baseUnit?.toLowerCase()} × {formatCurrency(item.pricePerBaseUnit)}/{item.product?.baseUnit?.toLowerCase()} = {formatCurrency(item.calculatedAmount)}
                        </div>
                      </div>
                      <div className="text-right shrink-0 font-bold font-mono">
                        {formatCurrency(item.calculatedAmount)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Status Update Form */}
              <form onSubmit={handleUpdateOrderStatus} className="border-t border-border/60 pt-4 text-left">
                <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Fulfillment Action</h4>
                <div className="flex flex-col sm:flex-row gap-3">
                  <select
                    value={tempOrderStatus}
                    onChange={(e) => setTempOrderStatus(e.target.value as any)}
                    className="flex h-9 w-full sm:w-64 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm transition-colors focus:outline-none"
                  >
                    <option value="PENDING">Pending (Awaiting fulfillment)</option>
                    <option value="PROCESSING">Processing (Packaging items)</option>
                    <option value="SHIPPED">Shipped (Dispatched to carrier)</option>
                    <option value="DELIVERED">Delivered (Completed checkout)</option>
                    <option value="CANCELLED">Cancelled (Restores stock levels!)</option>
                  </select>
                  <Button type="submit" disabled={isPending} className="bg-primary text-white cursor-pointer h-9 px-4">
                    {isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                    Update Status
                  </Button>
                </div>
                {tempOrderStatus === 'CANCELLED' && selectedOrder.status !== 'CANCELLED' && (
                  <div className="mt-2 text-[10px] text-rose-500 font-semibold flex items-center gap-1">
                    <AlertCircle className="h-3.5 w-3.5" /> Warning: Setting status to Cancelled will automatically restore all product stocks!
                  </div>
                )}
              </form>
            </div>
          )}
          <DialogFooter className="border-t border-border/60 pt-3">
            <Button variant="ghost" onClick={() => setIsOrderOpen(false)} className="cursor-pointer">Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* DIALOG B: Quotation Detail & Admin Actions */}
      <Dialog open={isQuotationOpen} onOpenChange={setIsQuotationOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader className="border-b border-border pb-3">
            <div className="flex justify-between items-center pr-6">
              <DialogTitle className="text-lg font-bold flex items-center gap-2">
                <FileText className="h-5 w-5 text-indigo-500" /> Quotation Auditor
              </DialogTitle>
              {selectedQuotation && getQuotationStatusBadge(selectedQuotation.status)}
            </div>
            <DialogDescription className="text-left text-xs font-mono">
              Quotation ID: #{selectedQuotation?.id.toUpperCase()}
            </DialogDescription>
          </DialogHeader>

          {selectedQuotation && (
            <div className="space-y-6 my-4 text-xs">
              {/* Info grid */}
              <div className="grid grid-cols-2 gap-4 text-xs bg-muted/40 p-3.5 rounded-lg border border-border/40 text-left">
                <div className="space-y-1">
                  <span className="text-muted-foreground block text-[9px] uppercase font-bold tracking-wider">Client Info</span>
                  <div className="font-semibold text-foreground">{selectedQuotation.clientName}</div>
                  <div className="text-muted-foreground">{selectedQuotation.clientEmail}</div>
                </div>
                <div className="space-y-1 text-right">
                  <span className="text-muted-foreground block text-[9px] uppercase font-bold tracking-wider">Drafted By Agent</span>
                  <div className="font-semibold text-foreground">{selectedQuotation.user?.name || 'Seeder'}</div>
                  <div className="text-muted-foreground">{selectedQuotation.user?.email || 'system'}</div>
                </div>
              </div>

              {/* Items details */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider text-left">Conversion Trace Records</h4>
                <div className="border border-border/80 rounded-lg overflow-hidden divide-y divide-border/60">
                  {selectedQuotation.items.map((item) => (
                    <div key={item.id} className="p-3 flex justify-between items-start text-left bg-card">
                      <div className="space-y-1">
                        <div className="font-semibold text-foreground">{item.product?.name || 'Unknown Product'}</div>
                        <div className="text-[10px] font-mono text-muted-foreground">{item.product?.sku}</div>
                        
                        <div className="text-[10px] text-muted-foreground font-mono bg-background/50 border border-border/40 p-2 rounded mt-2">
                          <span className="font-bold text-indigo-500">Unit Conversion Audit:</span>
                          <br />
                          Entered Quantity: {item.enteredQuantity} {item.enteredUnit} (Multiplier: {item.conversionFactor})
                          <br />
                          Converted Stored Quantity: {formatQuantity(item.convertedQuantity, 2)} {item.product?.baseUnit?.toLowerCase()}
                          <br />
                          Pricing Arithmetic: {formatQuantity(item.convertedQuantity, 2)} {item.product?.baseUnit?.toLowerCase()} × {formatCurrency(item.pricePerBaseUnit)}/{item.product?.baseUnit?.toLowerCase()} = {formatCurrency(item.calculatedAmount)}
                        </div>
                      </div>
                      <div className="text-right shrink-0 font-bold font-mono">
                        {formatCurrency(item.calculatedAmount)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Status Update Buttons */}
              {selectedQuotation.status !== 'CONVERTED_TO_ORDER' && (
                <div className="border-t border-border/60 pt-4 text-left">
                  <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Override Status</h4>
                  <div className="flex gap-2 flex-wrap">
                    <Button
                      onClick={() => handleUpdateQuotationStatus(selectedQuotation.id, 'SENT')}
                      variant="outline"
                      disabled={isPending}
                      className="h-8 text-xs cursor-pointer"
                    >
                      Set Sent
                    </Button>
                    <Button
                      onClick={() => handleUpdateQuotationStatus(selectedQuotation.id, 'ACCEPTED')}
                      variant="outline"
                      disabled={isPending}
                      className="h-8 text-xs text-emerald-500 hover:text-emerald-600 cursor-pointer"
                    >
                      Set Accepted
                    </Button>
                    <Button
                      onClick={() => handleUpdateQuotationStatus(selectedQuotation.id, 'REJECTED')}
                      variant="outline"
                      disabled={isPending}
                      className="h-8 text-xs text-rose-500 hover:text-rose-600 cursor-pointer"
                    >
                      Set Rejected
                    </Button>
                    <Button
                      onClick={() => handleUpdateQuotationStatus(selectedQuotation.id, 'EXPIRED')}
                      variant="outline"
                      disabled={isPending}
                      className="h-8 text-xs text-amber-500 hover:text-amber-600 cursor-pointer"
                    >
                      Set Expired
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
          <DialogFooter className="border-t border-border/60 pt-3">
            <Button variant="ghost" onClick={() => setIsQuotationOpen(false)} className="cursor-pointer">Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
