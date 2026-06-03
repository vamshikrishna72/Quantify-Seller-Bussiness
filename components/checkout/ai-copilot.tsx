'use client';

import * as React from 'react';
import { useToast } from '@/hooks/use-toast';
import { Card, CardHeader, CardTitle, CardContent, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { formatCurrency, formatQuantity } from '@/lib/pricing';
import { Sparkles, Brain, Clipboard, Check, HelpCircle, AlertCircle, Percent, Mail, Loader2, RotateCw } from 'lucide-react';
import { Decimal } from 'decimal.js';

interface CartItem {
  productId: string;
  sku: string;
  name: string;
  baseUnit: 'G' | 'ML' | 'UNIT';
  pricePerBaseUnit: number;
  enteredQuantity: number;
  enteredUnit: string;
  conversionFactor: number;
  convertedQuantity: number;
  calculatedAmount: number;
}

interface AICopilotProps {
  cart: CartItem[];
  clientName: string;
  clientEmail: string;
  appliedDiscount: number;
  onApplyDiscount: (percent: number) => void;
}

export function AICopilot({ cart, clientName, clientEmail, appliedDiscount, onApplyDiscount }: AICopilotProps) {
  const { toast } = useToast();
  const [isAnalyzing, setIsAnalyzing] = React.useState(false);
  const [analysisResult, setAnalysisResult] = React.useState<any | null>(null);
  const [isCopied, setIsCopied] = React.useState(false);

  const subtotal = React.useMemo(() => {
    return cart.reduce((sum, item) => new Decimal(sum).add(item.calculatedAmount).toNumber(), 0);
  }, [cart]);

  // Run AI/Heuristic Analysis
  const runAnalysis = () => {
    setIsAnalyzing(true);
    setAnalysisResult(null);

    // Simulate AI thinking and calculation delay for beautiful premium feel
    setTimeout(() => {
      // 1. Analyze Email Domain for B2B Priority
      let domain = 'unknown';
      let isCorporate = false;
      let corporateName = '';
      
      if (clientEmail && clientEmail.includes('@')) {
        domain = clientEmail.split('@')[1].toLowerCase();
        const commonConsumer = ['gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com', 'icloud.com', 'aol.com', 'mail.com'];
        if (!commonConsumer.includes(domain)) {
          isCorporate = true;
          // Capitalize first letter of domain name for B2B name
          corporateName = domain.split('.')[0];
          corporateName = corporateName.charAt(0).toUpperCase() + corporateName.slice(1);
        }
      }

      // 2. Analyze Volume Heuristics
      let highVolumeItem = '';
      let isHighVolume = false;
      cart.forEach((item) => {
        // High volume thresholds
        if (
          (item.baseUnit === 'G' && item.convertedQuantity >= 10000) || // >= 10kg
          (item.baseUnit === 'ML' && item.convertedQuantity >= 10000) || // >= 10L
          (item.baseUnit === 'UNIT' && item.convertedQuantity >= 50)     // >= 50 units
        ) {
          isHighVolume = true;
          highVolumeItem = item.name;
        }
      });

      // 3. Calculate Discount Heuristics
      let discount = 0;
      const rationales: string[] = [];

      if (isCorporate) {
        discount += 5;
        rationales.push(`Strategic enterprise account detected from domain (@${domain}). Applied B2B partner incentive (+5%).`);
      }

      if (subtotal >= 15000) {
        discount += 10;
        rationales.push(`Order value exceeds VIP subtotal boundary (₹15,000). Awarded Tier-2 bulk discount (+10%).`);
      } else if (subtotal >= 5000) {
        discount += 5;
        rationales.push(`Order value exceeds standard subtotal boundary (₹5,000). Awarded Tier-1 volume discount (+5%).`);
      }

      if (isHighVolume && !rationales.some(r => r.includes('VIP') || r.includes('boundary'))) {
        discount += 3;
        rationales.push(`High freight volume detected for "${highVolumeItem}". Applied bulk freight discount (+3%).`);
      }

      // Cap discount at 15%
      const finalDiscount = Math.min(15, discount);
      if (discount > 15) {
        rationales.push(`Cumulative adjustments exceeded max limit. Capped discount at platform ceiling (15%).`);
      }

      if (finalDiscount === 0) {
        rationales.push('Cart subtotal is below ₹5,000, and client is classified as consumer. Suggesting standard retail pricing.');
      }

      // 4. Generate Pitch Letter
      const clientSalutation = clientName ? clientName : 'Valued Customer';
      const discountText = finalDiscount > 0 
        ? `\nAs a special incentive, we have applied a custom ${finalDiscount}% discount to this quotation.\nOriginal Subtotal: ${formatCurrency(subtotal)}\nDiscounted Grand Total: ${formatCurrency(subtotal * (1 - finalDiscount / 100))}\n` 
        : `\nGrand Total: ${formatCurrency(subtotal)}\n`;

      const itemRows = cart.map(item => {
        const qtyFormatted = `${item.enteredQuantity} ${item.enteredUnit}`;
        const conversionDetails = item.conversionFactor !== 1 
          ? ` (converted to ${formatQuantity(item.convertedQuantity, 2)} ${item.baseUnit.toLowerCase()} via ${item.enteredUnit} multiplier ${item.conversionFactor})`
          : '';
        return `- ${item.name}: ${qtyFormatted}${conversionDetails} @ ${formatCurrency(item.pricePerBaseUnit)}/${item.baseUnit.toLowerCase()} = ${formatCurrency(item.calculatedAmount)}`;
      }).join('\n');

      const pitchText = `Subject: Quantify Quotation & Product Proposal for ${clientSalutation}

Dear ${clientSalutation},

Thank you for choosing Quantify Platform for your inventory and business logistics. We are pleased to present our formal commercial proposal.

At Quantify, we enforce extreme transparency in billing. Below is the full line-item trace of your order, including conversion factor details:

${itemRows}
${discountText}
Terms & Conditions:
1. Prices are quoted in Indian Rupees (₹) and include all applicable warehouse handling.
2. This quotation remains valid for a period of 30 days from the date of issue.
3. Quantities are held in reserve once this quotation is converted to an active Sales Order.

Should you have any questions or require revisions, please do not hesitate to contact our sales desk. We look forward to partnering with you.

Warm regards,
Quantify Sales & Automation Desk`;

      setAnalysisResult({
        discount: finalDiscount,
        rationales,
        pitchText,
        isCorporate,
        corporateName,
      });
      setIsAnalyzing(false);
      
      toast({
        title: 'Analysis Complete',
        description: `Pricing Copilot recommended a ${finalDiscount}% discount.`,
        variant: 'success',
      });
    }, 1200);
  };

  const handleCopyPitch = () => {
    if (!analysisResult?.pitchText) return;
    navigator.clipboard.writeText(analysisResult.pitchText);
    setIsCopied(true);
    toast({
      title: 'Copied to Clipboard',
      description: 'The personalized pitch email draft was copied successfully.',
      variant: 'success',
    });
    setTimeout(() => setIsCopied(false), 2000);
  };

  return (
    <Card className="border-border/80 bg-gradient-to-br from-card to-indigo-950/10 dark:to-indigo-950/20 backdrop-blur-md shadow-lg relative overflow-hidden">
      {/* Decorative gradient overlay */}
      <div className="absolute -top-12 -right-12 w-28 h-28 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none" />
      <div className="absolute -bottom-12 -left-12 w-28 h-28 bg-violet-500/10 rounded-full blur-2xl pointer-events-none" />

      <CardHeader className="pb-3 text-left">
        <div className="flex justify-between items-center">
          <CardTitle className="text-sm font-bold uppercase tracking-wider text-indigo-500 flex items-center gap-1.5">
            <Brain className="h-4.5 w-4.5 animate-pulse" /> AI Pricing Copilot
          </CardTitle>
          <Badge variant="outline" className="text-[9px] border-indigo-500/30 text-indigo-500 font-mono">
            Optimizing Heuristics
          </Badge>
        </div>
        <CardDescription className="text-xs">
          Analyze cart margins, detect client B2B potential, and generate custom proposals.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4 text-left text-xs">
        {/* Analysis trigger */}
        {!analysisResult && !isAnalyzing && (
          <div className="py-6 text-center border border-dashed border-indigo-500/20 rounded-lg bg-indigo-500/[0.02]">
            <Brain className="h-8 w-8 text-indigo-500/40 mx-auto mb-2" />
            <p className="text-muted-foreground mb-3 text-[11px] px-4">
              Click below to run automated margin audit logs and construct client-tailored discount incentives.
            </p>
            <Button
              type="button"
              onClick={runAnalysis}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs h-8 cursor-pointer shadow-md shadow-indigo-500/10"
            >
              Analyze Checkout with AI
            </Button>
          </div>
        )}

        {/* Loading state */}
        {isAnalyzing && (
          <div className="py-8 text-center flex flex-col items-center justify-center space-y-3">
            <Loader2 className="h-8 w-8 text-indigo-500 animate-spin" />
            <p className="text-indigo-500 font-semibold font-mono text-[10px] uppercase tracking-widest animate-pulse">
              Running Copilot Engine...
            </p>
          </div>
        )}

        {/* Analysis Results Display */}
        {analysisResult && (
          <div className="space-y-4 animate-in fade-in duration-200">
            {/* Discount summary */}
            <div className="flex items-center justify-between p-3 rounded-lg bg-indigo-500/5 dark:bg-indigo-950/30 border border-indigo-500/20">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-indigo-500/10 flex items-center justify-center text-indigo-500">
                  <Percent className="h-4 w-4" />
                </div>
                <div>
                  <span className="text-[10px] text-muted-foreground uppercase block font-bold">Suggested Discount</span>
                  <span className="font-mono font-black text-sm text-indigo-500">
                    {analysisResult.discount}% Recommended
                  </span>
                </div>
              </div>

              {analysisResult.discount > 0 && appliedDiscount === 0 ? (
                <Button
                  type="button"
                  onClick={() => onApplyDiscount(analysisResult.discount)}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-bold h-7 px-2.5 cursor-pointer"
                >
                  Apply Discount
                </Button>
              ) : analysisResult.discount > 0 && appliedDiscount > 0 ? (
                <Badge variant="success" className="h-6 flex items-center gap-0.5">
                  <Check className="h-3 w-3" /> Discount Applied
                </Badge>
              ) : (
                <span className="text-[10px] text-muted-foreground font-mono">Retail Standard</span>
              )}
            </div>

            {/* Business rationales */}
            <div className="space-y-2">
              <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider block">
                Analysis Rationale:
              </span>
              <div className="bg-background/60 rounded-lg p-2.5 border border-border/60 space-y-1.5 font-mono text-[10px] leading-relaxed">
                {analysisResult.rationales.map((rationale: string, idx: number) => (
                  <div key={idx} className="flex items-start gap-1">
                    <span className="text-indigo-500 shrink-0">▸</span>
                    <span className="text-foreground">{rationale}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Pitch Email Accordion */}
            <div className="space-y-2">
              <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider block flex justify-between items-center">
                <span>Tailored Commercial Proposal:</span>
                <button
                  type="button"
                  onClick={handleCopyPitch}
                  className="text-indigo-500 hover:text-indigo-600 font-semibold flex items-center gap-1 font-sans text-[10px] cursor-pointer"
                >
                  {isCopied ? (
                    <><Check className="h-3 w-3" /> Copied</>
                  ) : (
                    <><Clipboard className="h-3 w-3" /> Copy Pitch</>
                  )}
                </button>
              </span>
              <div className="relative">
                <textarea
                  readOnly
                  value={analysisResult.pitchText}
                  className="w-full h-32 p-2.5 rounded-lg bg-background/50 border border-border/80 font-mono text-[9px] leading-normal text-muted-foreground focus:outline-none resize-none"
                />
                <div className="absolute bottom-2 right-2 p-1 bg-background/90 border border-border/40 rounded text-[8px] text-muted-foreground pointer-events-none flex items-center gap-0.5 select-none font-sans">
                  <Mail className="h-2.5 w-2.5" /> B2B Pitch Draft
                </div>
              </div>
            </div>
          </div>
        )}
      </CardContent>

      {analysisResult && (
        <CardFooter className="pt-0 border-t border-border/40 p-4 bg-muted/[0.04]">
          <Button
            type="button"
            variant="ghost"
            onClick={runAnalysis}
            className="w-full h-8 text-[10px] text-muted-foreground hover:text-indigo-500 font-semibold cursor-pointer"
          >
            <RotateCw className="h-3 w-3 mr-1" /> Re-Analyze Parameters
          </Button>
        </CardFooter>
      )}
    </Card>
  );
}
