'use client';

import * as React from 'react';
import { useToast } from '@/hooks/use-toast';
import { updateQuotationStatusAction, createOrderAction } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { formatCurrency, formatQuantity } from '@/lib/pricing';
import { FileText, Download, Check, RefreshCw, Eye, Calendar, User, Mail, Search, AlertCircle, ShoppingCart } from 'lucide-react';
import { Input } from '@/components/ui/input';

interface QuotationItem {
  id: string;
  productId: string;
  enteredQuantity: number;
  enteredUnit: string;
  conversionFactor: number;
  convertedQuantity: number;
  pricePerBaseUnit: number;
  calculatedAmount: number;
  product: { name: string; sku: string; baseUnit: string };
}

interface Quotation {
  id: string;
  userId: string;
  clientName: string;
  clientEmail: string;
  status: 'DRAFT' | 'SENT' | 'ACCEPTED' | 'REJECTED' | 'EXPIRED' | 'CONVERTED_TO_ORDER';
  totalAmount: number;
  createdAt: string;
  items: QuotationItem[];
}

export function QuotationBrowser({ initialQuotations }: { initialQuotations: Quotation[] }) {
  const { toast } = useToast();
  const [quotations, setQuotations] = React.useState<Quotation[]>(initialQuotations);
  const [search, setSearch] = React.useState('');
  const [selectedStatus, setSelectedStatus] = React.useState('ALL');
  const [selectedQuotation, setSelectedQuotation] = React.useState<Quotation | null>(null);
  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const [isPending, setIsPending] = React.useState(false);

  // Synchronize initial prop changes
  React.useEffect(() => {
    setQuotations(initialQuotations);
  }, [initialQuotations]);

  // Filter & Search
  const filtered = React.useMemo(() => {
    return quotations.filter((q) => {
      const matchSearch =
        q.clientName.toLowerCase().includes(search.toLowerCase()) ||
        q.clientEmail.toLowerCase().includes(search.toLowerCase()) ||
        q.id.toLowerCase().includes(search.toLowerCase());
      
      const matchStatus = selectedStatus === 'ALL' || q.status === selectedStatus;
      
      return matchSearch && matchStatus;
    });
  }, [quotations, search, selectedStatus]);

  const viewDetails = (q: Quotation) => {
    setSelectedQuotation(q);
    setIsModalOpen(true);
  };

  const handleUpdateStatus = async (id: string, newStatus: any) => {
    setIsPending(true);
    try {
      const result = await updateQuotationStatusAction(id, newStatus);
      if (result.success) {
        setQuotations((prev) =>
          prev.map((q) => (q.id === id ? { ...q, status: newStatus } : q))
        );
        if (selectedQuotation?.id === id) {
          setSelectedQuotation((prev) => (prev ? { ...prev, status: newStatus } : null));
        }
        toast({
          title: 'Status Updated',
          description: `Quotation status set to ${newStatus}.`,
          variant: 'success',
        });
      } else {
        toast({
          title: 'Failed to update status',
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

  const handleConvertToOrder = async (q: Quotation) => {
    setIsPending(true);
    try {
      const items = q.items.map((i) => ({
        productId: i.productId,
        enteredQuantity: Number(i.enteredQuantity),
        enteredUnit: i.enteredUnit,
        conversionFactor: Number(i.conversionFactor),
        convertedQuantity: Number(i.convertedQuantity),
        pricePerBaseUnit: Number(i.pricePerBaseUnit),
        calculatedAmount: Number(i.calculatedAmount),
      }));

      const result = await createOrderAction(q.clientName, q.clientEmail, items, q.id);

      if (result.success) {
        setQuotations((prev) =>
          prev.map((item) => (item.id === q.id ? { ...item, status: 'CONVERTED_TO_ORDER' } : item))
        );
        setIsModalOpen(false);
        toast({
          title: 'Converted to Order!',
          description: `Sales Order #${result.orderId?.slice(0, 8)} has been generated and stock deducted.`,
          variant: 'success',
        });
      } else {
        toast({
          title: 'Conversion Failed',
          description: result.error || 'Failed to place order from quotation.',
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

  // HTML Print PDF Exporter
  const handleExportPDF = (q: Quotation) => {
    // Generate beautiful clean invoice page
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      toast({
        title: 'Blocker Warning',
        description: 'Please allow popups to export printable quotations.',
        variant: 'warning',
      });
      return;
    }

    const itemsRows = q.items
      .map(
        (item) => `
      <tr style="border-bottom: 1px solid #e4e4e7;">
        <td style="padding: 12px 0; font-weight: 500;">
          ${item.product.name}
          <div style="font-size: 10px; color: #71717a; font-family: monospace;">${item.product.sku}</div>
        </td>
        <td style="padding: 12px 0; text-align: center;">${item.enteredQuantity} ${item.enteredUnit}</td>
        <td style="padding: 12px 0; text-align: center; color: #71717a; font-size: 11px;">
          1:${item.conversionFactor}<br>
          (${formatQuantity(item.convertedQuantity, 2)} ${item.product.baseUnit.toLowerCase()})
        </td>
        <td style="padding: 12px 0; text-align: center; font-family: monospace;">
          ${formatCurrency(item.pricePerBaseUnit)}/${item.product.baseUnit.toLowerCase()}
        </td>
        <td style="padding: 12px 0; text-align: right; font-weight: 600; font-family: monospace;">
          ${formatCurrency(item.calculatedAmount)}
        </td>
      </tr>`
      )
      .join('');

    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Quotation #${q.id.slice(0, 8).toUpperCase()}</title>
        <meta charset="utf-8">
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #18181b; padding: 40px; margin: 0; line-height: 1.5; }
          .header { display: flex; justify-content: space-between; border-bottom: 2px solid #f4f4f5; padding-bottom: 24px; margin-bottom: 30px; }
          .title { font-size: 24px; font-weight: 800; color: #4f46e5; text-transform: uppercase; margin: 0; }
          .meta-box { margin-bottom: 30px; display: grid; grid-template-cols: 1fr 1fr; gap: 40px; }
          .client-box { border: 1px solid #e4e4e7; border-radius: 8px; padding: 16px; background-color: #fafafa; }
          .client-title { font-size: 11px; text-transform: uppercase; font-weight: 700; color: #71717a; margin-bottom: 6px; }
          table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
          th { border-bottom: 2px solid #e4e4e7; padding: 12px 0; text-align: left; font-size: 11px; text-transform: uppercase; color: #71717a; }
          .total-section { display: flex; justify-content: flex-end; }
          .total-box { width: 300px; border-top: 2px double #e4e4e7; padding-top: 12px; }
          .footer { text-align: center; color: #a1a1aa; font-size: 11px; margin-top: 60px; border-top: 1px solid #f4f4f5; padding-top: 20px; }
          @media print {
            body { padding: 0; }
            button { display: none; }
          }
        </style>
      </head>
      <body>
        <div style="max-width: 800px; margin: 0 auto;">
          <div class="header">
            <div>
              <div class="title">QUANTIFY PLATFORM</div>
              <div style="font-size: 12px; color: #71717a; margin-top: 4px;">Premium Inventory & Billing Solutions</div>
            </div>
            <div style="text-align: right;">
              <div style="font-weight: 800; font-size: 16px;">QUOTATION SHEET</div>
              <div style="font-family: monospace; font-size: 12px; color: #71717a; margin-top: 4px;">ID: #${q.id.toUpperCase()}</div>
            </div>
          </div>

          <div style="display: flex; justify-content: space-between; margin-bottom: 30px; font-size: 13px;">
            <div>
              <div class="client-title">Prepared For:</div>
              <div style="font-weight: 700; font-size: 15px;">${q.clientName}</div>
              <div style="color: #4b5563;">${q.clientEmail}</div>
            </div>
            <div style="text-align: right;">
              <div class="client-title">Details:</div>
              <div><strong>Date:</strong> ${new Date(q.createdAt).toLocaleDateString()}</div>
              <div><strong>Status:</strong> ${q.status.replace(/_/g, ' ')}</div>
            </div>
          </div>

          <table>
            <thead>
              <tr>
                <th style="width: 40%;">Product</th>
                <th style="width: 15%; text-align: center;">Entered Qty</th>
                <th style="width: 15%; text-align: center;">Conversion</th>
                <th style="width: 15%; text-align: center;">Base Price</th>
                <th style="width: 15%; text-align: right;">Amount</th>
              </tr>
            </thead>
            <tbody>
              ${itemsRows}
            </tbody>
          </table>

          <div class="total-section">
            <div class="total-box">
              <div style="display: flex; justify-content: space-between; font-size: 14px; margin-bottom: 8px;">
                <span style="color: #71717a;">Subtotal:</span>
                <span style="font-family: monospace;">${formatCurrency(q.totalAmount)}</span>
              </div>
              <div style="display: flex; justify-content: space-between; font-size: 16px; font-weight: 800; border-top: 1px solid #e4e4e7; padding-top: 8px;">
                <span>Total Amount:</span>
                <span style="color: #4f46e5; font-family: monospace;">${formatCurrency(q.totalAmount)}</span>
              </div>
            </div>
          </div>

          <div class="footer">
            <p>This is a formal quotation issued by Quantify SaaS Portal. Valid for 30 days from issued date.</p>
          </div>
        </div>

        <script>
          window.onload = function() {
            window.print();
          }
        </script>
      </body>
      </html>
    `;

    printWindow.document.write(htmlContent);
    printWindow.document.close();
  };

  const getStatusBadge = (status: string) => {
    if (status === 'DRAFT') return <Badge variant="secondary">Draft</Badge>;
    if (status === 'SENT') return <Badge variant="info">Sent</Badge>;
    if (status === 'ACCEPTED') return <Badge variant="success">Accepted</Badge>;
    if (status === 'REJECTED') return <Badge variant="destructive">Rejected</Badge>;
    if (status === 'EXPIRED') return <Badge variant="outline">Expired</Badge>;
    return <Badge className="bg-indigo-500/10 text-indigo-500 hover:bg-indigo-500/15 border-none">Converted Order</Badge>;
  };

  return (
    <div className="space-y-6">
      {/* Search and status controls */}
      <Card className="border-border bg-card/40 backdrop-blur-md">
        <CardContent className="p-4 flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="relative w-full md:max-w-sm">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search client name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 bg-background/50 border-border/80"
            />
          </div>

          {/* Status Tabs Trigger */}
          <div className="flex flex-wrap gap-1.5 justify-start w-full md:w-auto">
            {['ALL', 'DRAFT', 'SENT', 'ACCEPTED', 'REJECTED', 'CONVERTED_TO_ORDER'].map((status) => (
              <button
                key={status}
                onClick={() => setSelectedStatus(status)}
                className={`px-3 py-1 rounded-full text-xs font-semibold border transition cursor-pointer ${
                  selectedStatus === status
                    ? 'bg-primary text-primary-foreground border-transparent shadow shadow-indigo-500/10'
                    : 'bg-background hover:bg-muted text-muted-foreground border-border/80'
                }`}
              >
                {status.replace(/_/g, ' ')}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Quotations Table */}
      <Card className="border-border bg-card/60 backdrop-blur-md overflow-hidden">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm text-foreground">
              <thead className="bg-muted/40 border-b border-border/80 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="p-4">Quotation ID</th>
                  <th className="p-4">Client</th>
                  <th className="p-4">Created Date</th>
                  <th className="p-4 text-center">Items</th>
                  <th className="p-4">Total Amount</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {filtered.length > 0 ? (
                  filtered.map((q) => (
                    <tr key={q.id} className="hover:bg-muted/10 transition duration-150">
                      <td className="p-4 font-mono font-semibold text-xs text-indigo-600 dark:text-indigo-400">
                        #{q.id.slice(0, 8).toUpperCase()}
                      </td>
                      <td className="p-4">
                        <div className="font-semibold">{q.clientName}</div>
                        <div className="text-xs text-muted-foreground">{q.clientEmail}</div>
                      </td>
                      <td className="p-4 text-muted-foreground">
                        {new Date(q.createdAt).toLocaleDateString()}
                      </td>
                      <td className="p-4 text-center font-semibold">{q.items.length}</td>
                      <td className="p-4 font-bold font-mono">{formatCurrency(q.totalAmount)}</td>
                      <td className="p-4">{getStatusBadge(q.status)}</td>
                      <td className="p-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => viewDetails(q)}
                            className="rounded-full w-8 h-8 text-muted-foreground hover:text-foreground cursor-pointer"
                            title="View Details"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleExportPDF(q)}
                            className="rounded-full w-8 h-8 text-muted-foreground hover:text-indigo-500 cursor-pointer"
                            title="Export PDF Invoice"
                          >
                            <Download className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-muted-foreground">
                      No quotations found matching selected status.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Details View Modal */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader className="border-b border-border/60 pb-3">
            <div className="flex justify-between items-center pr-6">
              <DialogTitle className="text-lg font-bold flex items-center gap-2">
                <FileText className="h-5 w-5 text-indigo-500" /> Quotation Details
              </DialogTitle>
              {selectedQuotation && getStatusBadge(selectedQuotation.status)}
            </div>
            <DialogDescription className="text-xs font-mono">
              Quotation ID: #{selectedQuotation?.id.toUpperCase()}
            </DialogDescription>
          </DialogHeader>

          {selectedQuotation && (
            <div className="space-y-6 my-4">
              {/* Info grid */}
              <div className="grid grid-cols-2 gap-4 text-xs bg-muted/30 p-3.5 rounded-lg border border-border/40 text-left">
                <div className="space-y-1">
                  <span className="text-muted-foreground block uppercase font-bold tracking-wider">Client Info</span>
                  <div className="font-semibold text-foreground">{selectedQuotation.clientName}</div>
                  <div className="text-muted-foreground">{selectedQuotation.clientEmail}</div>
                </div>
                <div className="space-y-1 text-right">
                  <span className="text-muted-foreground block uppercase font-bold tracking-wider">Details</span>
                  <div><strong>Issued:</strong> {new Date(selectedQuotation.createdAt).toLocaleString()}</div>
                  <div><strong>Total Value:</strong> {formatCurrency(selectedQuotation.totalAmount)}</div>
                </div>
              </div>

              {/* Items List */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider text-left">Quoted Products</h4>
                <div className="border border-border/80 rounded-lg overflow-hidden divide-y divide-border/60">
                  {selectedQuotation.items.map((item) => (
                    <div key={item.id} className="p-3 flex justify-between items-start text-xs text-left bg-card">
                      <div className="space-y-1">
                        <div className="font-semibold">{item.product?.name || 'Unknown Product'}</div>
                        <div className="text-[10px] font-mono text-muted-foreground">{item.product?.sku}</div>
                        
                        {/* Conversion parameters explicitly shown */}
                        <div className="text-[10px] text-muted-foreground font-mono bg-background/50 border border-border/40 rounded p-1.5 mt-2">
                          <span className="font-bold text-indigo-500">Unit Conversion Trace:</span>
                          <br />
                          Entered Quantity: {item.enteredQuantity} {item.enteredUnit} (Multiplier: {item.conversionFactor})
                          <br />
                          Converted Stored Quantity: {formatQuantity(item.convertedQuantity, 2)} {item.product?.baseUnit?.toLowerCase()}
                          <br />
                          Pricing Math: {formatQuantity(item.convertedQuantity, 2)} {item.product?.baseUnit?.toLowerCase()} × {formatCurrency(item.pricePerBaseUnit)}/{item.product?.baseUnit?.toLowerCase()}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-bold font-mono">{formatCurrency(item.calculatedAmount)}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          <DialogFooter className="border-t border-border/60 pt-4 flex gap-2">
            {selectedQuotation && selectedQuotation.status !== 'CONVERTED_TO_ORDER' && (
              <>
                {selectedQuotation.status === 'DRAFT' && (
                  <Button
                    onClick={() => handleUpdateStatus(selectedQuotation.id, 'SENT')}
                    disabled={isPending}
                    variant="outline"
                    className="cursor-pointer"
                  >
                    Mark as Sent
                  </Button>
                )}
                {selectedQuotation.status === 'SENT' && (
                  <>
                    <Button
                      onClick={() => handleUpdateStatus(selectedQuotation.id, 'ACCEPTED')}
                      disabled={isPending}
                      variant="outline"
                      className="cursor-pointer text-emerald-500 hover:text-emerald-600"
                    >
                      Mark Accepted
                    </Button>
                    <Button
                      onClick={() => handleUpdateStatus(selectedQuotation.id, 'REJECTED')}
                      disabled={isPending}
                      variant="outline"
                      className="cursor-pointer text-rose-500 hover:text-rose-600"
                    >
                      Mark Rejected
                    </Button>
                  </>
                )}
                {(selectedQuotation.status === 'ACCEPTED' || selectedQuotation.status === 'SENT') && (
                  <Button
                    onClick={() => handleConvertToOrder(selectedQuotation)}
                    disabled={isPending}
                    className="bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
                  >
                    <ShoppingCart className="h-4 w-4 mr-2" /> Convert to Active Order
                  </Button>
                )}
              </>
            )}
            <Button variant="ghost" onClick={() => setIsModalOpen(false)} className="cursor-pointer">
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
