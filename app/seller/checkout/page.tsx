'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useCart } from '@/hooks/use-cart';
import { useToast } from '@/hooks/use-toast';
import { createQuotationAction, createOrderAction } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatCurrency, formatQuantity } from '@/lib/pricing';
import { AICopilot } from '@/components/checkout/ai-copilot';
import { ShoppingBag, ArrowLeft, User, Mail, FileText, CheckCircle, Trash2, ArrowRight, Loader2, Sparkles } from 'lucide-react';
import Link from 'next/link';

export default function CheckoutPage() {
  const router = useRouter();
  const { cart, totalAmount, removeFromCart, clearCart } = useCart();
  const { toast } = useToast();

  const [clientName, setClientName] = React.useState('');
  const [clientEmail, setClientEmail] = React.useState('');
  const [isPending, setIsPending] = React.useState(false);
  const [appliedDiscount, setAppliedDiscount] = React.useState(0);

  const isCartEmpty = cart.length === 0;

  const handleCreateQuotation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName || !clientEmail) {
      toast({
        title: 'Missing information',
        description: 'Please provide client name and email.',
        variant: 'destructive',
      });
      return;
    }

    setIsPending(true);

    try {
      const items = cart.map((item) => {
        const factor = 1 - appliedDiscount / 100;
        const discountedAmount = Number((item.calculatedAmount * factor).toFixed(2));
        return {
          productId: item.productId,
          enteredQuantity: item.enteredQuantity,
          enteredUnit: item.enteredUnit,
          conversionFactor: item.conversionFactor,
          convertedQuantity: item.convertedQuantity,
          pricePerBaseUnit: item.pricePerBaseUnit,
          calculatedAmount: discountedAmount,
        };
      });

      const result = await createQuotationAction(clientName, clientEmail, items);

      if (result.success) {
        toast({
          title: 'Quotation Created',
          description: 'Quotation has been drafted and saved successfully.',
          variant: 'success',
        });
        clearCart();
        router.push('/seller/quotations');
      } else {
        toast({
          title: 'Submission Failed',
          description: result.error || 'Failed to submit quotation.',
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

  const handlePlaceOrder = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!clientName || !clientEmail) {
      toast({
        title: 'Missing information',
        description: 'Please provide client name and email.',
        variant: 'destructive',
      });
      return;
    }

    setIsPending(true);

    try {
      const items = cart.map((item) => {
        const factor = 1 - appliedDiscount / 100;
        const discountedAmount = Number((item.calculatedAmount * factor).toFixed(2));
        return {
          productId: item.productId,
          enteredQuantity: item.enteredQuantity,
          enteredUnit: item.enteredUnit,
          conversionFactor: item.conversionFactor,
          convertedQuantity: item.convertedQuantity,
          pricePerBaseUnit: item.pricePerBaseUnit,
          calculatedAmount: discountedAmount,
        };
      });

      const result = await createOrderAction(clientName, clientEmail, items);

      if (result.success) {
        toast({
          title: 'Order Placed Successfully',
          description: `Order #${result.orderId?.slice(0, 8)} has been placed. Stock was updated.`,
          variant: 'success',
        });
        clearCart();
        router.push('/seller/orders');
      } else {
        toast({
          title: 'Order Placement Failed',
          description: result.error || 'Failed to place order.',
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

  if (isCartEmpty) {
    return (
      <div className="max-w-2xl mx-auto py-16 px-4 text-center">
        <div className="w-16 h-16 rounded-full bg-muted/60 flex items-center justify-center mx-auto mb-6">
          <ShoppingBag className="h-8 w-8 text-muted-foreground/60" />
        </div>
        <h2 className="text-2xl font-bold tracking-tight mb-2">Your Cart is Empty</h2>
        <p className="text-sm text-muted-foreground mb-8 max-w-sm mx-auto">
          Go back to the catalog, pick a product, select your unit and quantity, and click Add to Cart.
        </p>
        <Link href="/seller">
          <Button className="bg-primary text-white cursor-pointer">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Catalog
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Back button */}
      <div className="flex items-center">
        <Link href="/seller" className="text-xs font-semibold text-muted-foreground hover:text-foreground flex items-center gap-1.5 transition">
          <ArrowLeft className="h-4 w-4" /> Back to Catalog
        </Link>
      </div>

      <h1 className="text-3xl font-extrabold tracking-tight text-left">Checkout Flow</h1>

      <div className="grid grid-cols-12 gap-8 items-start">
        {/* Cart items list */}
        <div className="col-span-12 lg:col-span-7 space-y-4">
          <Card className="border-border bg-card/40 backdrop-blur-md">
            <CardHeader className="border-b border-border/60">
              <CardTitle className="text-md flex items-center gap-2">
                <ShoppingBag className="h-5 w-5 text-indigo-500" /> Cart Items Summary
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0 divide-y divide-border/60">
              {cart.map((item) => (
                <div key={item.productId} className="p-4 flex justify-between items-start text-left hover:bg-muted/10 transition">
                  <div className="space-y-1 pr-4">
                    <h4 className="text-sm font-bold text-foreground leading-tight">{item.name}</h4>
                    <span className="text-[10px] font-mono text-muted-foreground uppercase">{item.sku}</span>
                    
                    {/* Unit conversion trace */}
                    <div className="text-[10px] text-muted-foreground font-mono bg-background/50 border border-border/40 rounded p-1.5 mt-2">
                      <span className="font-bold text-indigo-500">Conversion Trace:</span>
                      <br />
                      {item.enteredQuantity} {item.enteredUnit} × {item.conversionFactor} = {formatQuantity(item.convertedQuantity, 2)} {item.baseUnit.toLowerCase()}
                      <br />
                      {formatQuantity(item.convertedQuantity, 2)} {item.baseUnit.toLowerCase()} × {formatCurrency(item.pricePerBaseUnit)}/{item.baseUnit.toLowerCase()}
                    </div>
                  </div>

                  <div className="flex flex-col items-end justify-between h-full min-h-[90px] shrink-0">
                    <button
                      onClick={() => removeFromCart(item.productId)}
                      className="text-muted-foreground hover:text-destructive p-1 rounded transition-colors cursor-pointer"
                      title="Remove item"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                    <span className="font-bold font-mono text-sm text-foreground">
                      {formatCurrency(item.calculatedAmount)}
                    </span>
                  </div>
                </div>
              ))}
            </CardContent>
            
            <CardFooter className="bg-muted/10 border-t border-border/60 p-4 flex flex-col gap-2">
              <div className="flex justify-between items-center w-full">
                <span className="text-sm font-semibold text-muted-foreground">Subtotal:</span>
                <span className={`text-sm font-mono ${appliedDiscount > 0 ? 'line-through text-muted-foreground' : 'font-bold text-foreground'}`}>
                  {formatCurrency(totalAmount)}
                </span>
              </div>
              {appliedDiscount > 0 && (
                <>
                  <div className="flex justify-between items-center w-full text-indigo-500 text-xs font-bold">
                    <span>AI Recommended Discount:</span>
                    <span>-{appliedDiscount}%</span>
                  </div>
                  <div className="flex justify-between items-center w-full border-t border-border/40 pt-2 text-sm font-bold text-foreground">
                    <span>Discounted Total:</span>
                    <span className="text-lg font-black font-mono text-emerald-500">
                      {formatCurrency(totalAmount * (1 - appliedDiscount / 100))}
                    </span>
                  </div>
                </>
              )}
            </CardFooter>
          </Card>
        </div>

        {/* Client & Checkout form */}
        <div className="col-span-12 lg:col-span-5 space-y-6">
          <Card className="border-border bg-card/60 backdrop-blur-md shadow-lg">
            <CardHeader>
              <CardTitle className="text-md flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-indigo-500" /> Client Details
              </CardTitle>
              <CardDescription>Enter client details to finalize operations.</CardDescription>
            </CardHeader>
            <form onSubmit={handleCreateQuotation}>
              <CardContent className="space-y-4">
                <div className="space-y-1.5 text-left">
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5" /> Client Name
                  </label>
                  <Input
                    placeholder="e.g. John Doe"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    required
                    disabled={isPending}
                    className="bg-background/80"
                  />
                </div>
                <div className="space-y-1.5 text-left">
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5" /> Client Email
                  </label>
                  <Input
                    type="email"
                    placeholder="e.g. john@client.com"
                    value={clientEmail}
                    onChange={(e) => setClientEmail(e.target.value)}
                    required
                    disabled={isPending}
                    className="bg-background/80"
                  />
                </div>
              </CardContent>
              <CardFooter className="flex flex-col gap-3">
                <Button
                  type="submit"
                  disabled={isPending}
                  className="w-full bg-secondary hover:bg-secondary/85 text-secondary-foreground border border-border/80 cursor-pointer"
                >
                  {isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <FileText className="mr-2 h-4 w-4" />
                  )}
                  Save as Quotation Draft
                </Button>
                <Button
                  type="button"
                  onClick={handlePlaceOrder}
                  disabled={isPending}
                  className="w-full bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-600 hover:to-violet-700 text-white cursor-pointer shadow-md shadow-indigo-500/10"
                >
                  {isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <CheckCircle className="mr-2 h-4 w-4" />
                  )}
                  Place Order Directly
                </Button>
              </CardFooter>
            </form>
          </Card>

          <AICopilot
            cart={cart}
            clientName={clientName}
            clientEmail={clientEmail}
            appliedDiscount={appliedDiscount}
            onApplyDiscount={setAppliedDiscount}
          />
        </div>
      </div>
    </div>
  );
}
