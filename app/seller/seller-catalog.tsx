'use client';

import * as React from 'react';
import { useCart } from '@/hooks/use-cart';
import { useToast } from '@/hooks/use-toast';
import { getConversionFactor, convertToInternalQuantity, calculateTotalPrice, formatCurrency, formatQuantity, UNIT_LABELS } from '@/lib/pricing';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Search, SlidersHorizontal, Scale, Droplet, Layers, HelpCircle, ArrowRight, ShoppingCart, Check, AlertCircle } from 'lucide-react';
import { Decimal } from 'decimal.js';

const getProductImage = (sku: string) => {
  if (sku.includes('RICE')) return '/images/rice.png';
  if (sku.includes('OLIVE')) return '/images/olive_oil.png';
  if (sku.includes('DET')) return '/images/detergent.png';
  if (sku.includes('SCREW')) return '/images/screws.png';
  if (sku.includes('BOX')) return '/images/box.png';
  return null;
};

interface Product {
  id: string;
  name: string;
  sku: string;
  description?: string;
  categoryId: string;
  baseUnit: 'G' | 'ML' | 'UNIT';
  pricePerBaseUnit: number;
  stockQuantity: number;
  lowStockLimit: number;
  category: { id: string; name: string };
}

interface Category {
  id: string;
  name: string;
  slug: string;
}

interface SellerCatalogProps {
  products: Product[];
  categories: Category[];
}

export function SellerCatalog({ products, categories }: SellerCatalogProps) {
  const { addToCart, cart } = useCart();
  const { toast } = useToast();

  // Search & Filtering states
  const [searchQuery, setSearchQuery] = React.useState('');
  const [selectedCategory, setSelectedCategory] = React.useState('all');
  const [sortBy, setSortBy] = React.useState('name-asc');
  const [onlyInStock, setOnlyInStock] = React.useState(false);

  // Selected product & calculation states
  const [selectedProduct, setSelectedProduct] = React.useState<Product | null>(null);
  const [calcQuantity, setCalcQuantity] = React.useState<number>(1);
  const [calcUnit, setCalcUnit] = React.useState<string>('');

  // Auto-set default unit when selected product changes
  React.useEffect(() => {
    if (selectedProduct) {
      if (selectedProduct.baseUnit === 'G') {
        setCalcUnit('kg'); // default user friendly unit for weight
      } else if (selectedProduct.baseUnit === 'ML') {
        setCalcUnit('L'); // default user friendly unit for liquids
      } else {
        setCalcUnit('unit'); // default user friendly unit for counts
      }
      setCalcQuantity(1);
    }
  }, [selectedProduct]);

  // Fuzzy filter products
  const filteredProducts = React.useMemo(() => {
    let result = [...products];

    // Search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(query) ||
          p.sku.toLowerCase().includes(query) ||
          (p.description && p.description.toLowerCase().includes(query))
      );
    }

    // Category filter
    if (selectedCategory !== 'all') {
      result = result.filter((p) => p.categoryId === selectedCategory);
    }

    // Stock filter
    if (onlyInStock) {
      result = result.filter((p) => p.stockQuantity > 0);
    }

    // Sorting
    result.sort((a, b) => {
      if (sortBy === 'name-asc') return a.name.localeCompare(b.name);
      if (sortBy === 'name-desc') return b.name.localeCompare(a.name);
      if (sortBy === 'price-asc') return a.pricePerBaseUnit - b.pricePerBaseUnit;
      if (sortBy === 'price-desc') return b.pricePerBaseUnit - a.pricePerBaseUnit;
      if (sortBy === 'stock-asc') return a.stockQuantity - b.stockQuantity;
      return 0;
    });

    return result;
  }, [products, searchQuery, selectedCategory, sortBy, onlyInStock]);

  // Get active unit options for calculator
  const unitOptions = React.useMemo(() => {
    if (!selectedProduct) return [];
    if (selectedProduct.baseUnit === 'G') return ['g', 'kg', 'lb', 'oz'];
    if (selectedProduct.baseUnit === 'ML') return ['mL', 'L', 'gal', 'floz'];
    return ['unit', 'pack', 'box'];
  }, [selectedProduct]);

  // Pricing engine outputs
  const conversionResults = React.useMemo(() => {
    if (!selectedProduct || !calcUnit || isNaN(calcQuantity) || calcQuantity <= 0) {
      return {
        factor: new Decimal(1),
        convertedQty: new Decimal(0),
        totalPrice: new Decimal(0),
        hasStock: false,
      };
    }

    const factor = getConversionFactor(selectedProduct.baseUnit, calcUnit);
    const convertedQty = convertToInternalQuantity(calcQuantity, factor);
    const totalPrice = calculateTotalPrice(convertedQty, selectedProduct.pricePerBaseUnit);
    const hasStock = new Decimal(selectedProduct.stockQuantity).gte(convertedQty);

    return {
      factor,
      convertedQty,
      totalPrice,
      hasStock,
    };
  }, [selectedProduct, calcUnit, calcQuantity]);

  const handleAddToCart = () => {
    if (!selectedProduct) return;
    if (calcQuantity <= 0 || isNaN(calcQuantity)) {
      toast({
        title: 'Invalid quantity',
        description: 'Please enter a positive numeric quantity.',
        variant: 'destructive',
      });
      return;
    }

    if (!conversionResults.hasStock) {
      toast({
        title: 'Insufficient Stock',
        description: `Cannot add to cart. Request exceeds available stock.`,
        variant: 'destructive',
      });
      return;
    }

    addToCart(selectedProduct, calcQuantity, calcUnit);

    toast({
      title: 'Added to Cart',
      description: `${calcQuantity} ${calcUnit} of "${selectedProduct.name}" added successfully.`,
      variant: 'success',
    });
  };

  // Helper to format stock quantity cleanly for display
  const getFormattedStock = (product: Product) => {
    if (product.baseUnit === 'G') {
      const kgValue = Number(product.stockQuantity) / 1000;
      return `${formatQuantity(product.stockQuantity, 1)} g (${kgValue} kg)`;
    }
    if (product.baseUnit === 'ML') {
      const lValue = Number(product.stockQuantity) / 1000;
      return `${formatQuantity(product.stockQuantity, 1)} mL (${lValue} L)`;
    }
    return `${formatQuantity(product.stockQuantity, 0)} units`;
  };

  return (
    <div className="grid grid-cols-12 gap-8 items-start">
      {/* Product List Grid Column */}
      <div className="col-span-12 lg:col-span-7 space-y-6">
        {/* Filters and search card */}
        <Card className="border-border bg-card/40 backdrop-blur-md">
          <CardContent className="p-4 space-y-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search name, description, SKU..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 bg-background/50 border-border/80"
                />
              </div>
              <div className="flex gap-2">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="h-9 rounded-md border border-border bg-background/50 px-3 py-1 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
                >
                  <option value="name-asc">Sort: A-Z</option>
                  <option value="name-desc">Sort: Z-A</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                  <option value="stock-asc">Stock: Low to High</option>
                </select>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="h-9 rounded-md border border-border bg-background/50 px-3 py-1 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
                >
                  <option value="all">All Categories</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="inStockCheck"
                checked={onlyInStock}
                onChange={(e) => setOnlyInStock(e.target.checked)}
                className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
              />
              <label htmlFor="inStockCheck" className="text-xs font-medium text-muted-foreground select-none cursor-pointer">
                Show in-stock products only
              </label>
            </div>
          </CardContent>
        </Card>

        {/* Product Catalog List */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {filteredProducts.length > 0 ? (
            filteredProducts.map((p) => {
              const isSelected = selectedProduct?.id === p.id;
              const isLowStock = Number(p.stockQuantity) <= Number(p.lowStockLimit);
              const outOfStock = Number(p.stockQuantity) <= 0;

              return (
                <div
                  key={p.id}
                  onClick={() => setSelectedProduct(p)}
                  className={`group rounded-xl border p-4 transition-all duration-200 cursor-pointer text-left relative flex flex-col justify-between h-[215px] ${
                    isSelected
                      ? 'border-primary ring-1 ring-primary bg-primary/5 shadow-md shadow-indigo-500/5'
                      : 'border-border bg-card/60 hover:bg-card hover:border-border-muted hover:shadow-md'
                  }`}
                >
                  <div>
                    <div className="flex gap-3 items-start">
                      {getProductImage(p.sku) && (
                        <div className="w-14 h-14 rounded-lg overflow-hidden bg-muted border border-border/40 shrink-0 relative">
                          <img 
                            src={getProductImage(p.sku)!} 
                            alt={p.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                          />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-start gap-1">
                          <h3 className="font-semibold text-sm leading-tight line-clamp-2 group-hover:text-primary transition-colors">
                            {p.name}
                          </h3>
                        </div>
                        <span className="text-[9px] font-mono text-muted-foreground uppercase">{p.sku}</span>
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground mt-2 line-clamp-2">{p.description || 'No description provided.'}</p>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-border/50 flex justify-between items-end">
                    <div>
                      <span className="text-[10px] text-muted-foreground uppercase block font-medium">Base Price</span>
                      <span className="text-xs font-bold font-mono">
                        {formatCurrency(p.pricePerBaseUnit)} / {p.baseUnit.toLowerCase()}
                      </span>
                    </div>

                    <div className="text-right">
                      {outOfStock ? (
                        <Badge variant="destructive" className="text-[10px]">Out of Stock</Badge>
                      ) : isLowStock ? (
                        <Badge variant="warning" className="text-[10px] animate-pulse">Low Stock</Badge>
                      ) : (
                        <Badge variant="success" className="text-[10px]">In Stock</Badge>
                      )}
                      <span className="text-[10px] text-muted-foreground block mt-1 font-mono">{getFormattedStock(p)}</span>
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="col-span-2 py-12 text-center border border-dashed border-border rounded-xl bg-card/30">
              <span className="text-sm text-muted-foreground">No products match your search/filters.</span>
            </div>
          )}
        </div>
      </div>

      {/* Pricing Conversion Engine Panel */}
      <div className="col-span-12 lg:col-span-5 sticky top-24">
        {selectedProduct ? (
          <Card className="border-border bg-card/60 backdrop-blur-md shadow-lg overflow-hidden">
            <CardHeader className="bg-muted/30 border-b border-border/60">
              <div className="flex justify-between items-start">
                <div className="flex gap-3 items-center">
                  {getProductImage(selectedProduct.sku) && (
                    <div className="w-12 h-12 rounded-lg overflow-hidden bg-muted border border-border/60 shrink-0 relative">
                      <img 
                        src={getProductImage(selectedProduct.sku)!} 
                        alt={selectedProduct.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <div>
                    <Badge variant="outline" className="mb-1 text-[9px] uppercase tracking-wider font-bold">
                      {selectedProduct.category.name}
                    </Badge>
                    <CardTitle className="text-lg text-foreground font-bold leading-tight">{selectedProduct.name}</CardTitle>
                    <CardDescription className="text-xs font-mono">{selectedProduct.sku}</CardDescription>
                  </div>
                </div>
                <div className="flex flex-col items-end shrink-0">
                  <span className="text-[10px] text-muted-foreground uppercase">Base Stock</span>
                  <span className="text-xs font-semibold font-mono">{getFormattedStock(selectedProduct)}</span>
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-6 space-y-6">
              {/* Unit Input Fields */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5 text-left">
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Quantity</label>
                  <Input
                    type="number"
                    min="0.0001"
                    step="any"
                    value={calcQuantity}
                    onChange={(e) => setCalcQuantity(parseFloat(e.target.value))}
                    className="bg-background/80"
                  />
                </div>
                <div className="space-y-1.5 text-left">
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Unit</label>
                  <select
                    value={calcUnit}
                    onChange={(e) => setCalcUnit(e.target.value)}
                    className="flex h-9 w-full rounded-md border border-input bg-background/85 px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  >
                    {unitOptions.map((unit) => (
                      <option key={unit} value={unit}>
                        {UNIT_LABELS[unit] || unit}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* LIVE CONVERSION VISUAL MATHEMATICS ENGINE (Formula display) */}
              <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/5 dark:bg-indigo-950/20 p-4 space-y-3.5 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/5 rounded-full blur-xl pointer-events-none" />
                <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-wider block text-left">
                  Live Unit Conversion Engine
                </span>

                <div className="flex flex-col gap-3 font-mono text-xs">
                  {/* Step 1: Unit conversion */}
                  <div className="flex items-center justify-between border-b border-border/40 pb-2">
                    <span className="text-muted-foreground">Conversion Factor</span>
                    <span className="font-semibold text-foreground">
                      1 {calcUnit} = {formatQuantity(conversionResults.factor, 4)} {selectedProduct.baseUnit.toLowerCase()}
                    </span>
                  </div>

                  {/* Step 2: Math display */}
                  <div className="bg-background/50 rounded-lg p-2.5 space-y-2 border border-border/30 text-left">
                    <div className="text-muted-foreground text-[10px] uppercase font-bold tracking-wider">Calculation Trace:</div>
                    
                    {/* Visual formula block */}
                    <div className="flex flex-col gap-1.5 py-1 text-foreground/90">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="bg-indigo-500/10 text-indigo-500 px-1.5 py-0.5 rounded font-semibold">
                          {isNaN(calcQuantity) ? '0' : calcQuantity} {calcUnit}
                        </span>
                        <span className="text-muted-foreground">×</span>
                        <span className="text-muted-foreground">{formatQuantity(conversionResults.factor, 4)}</span>
                        <span className="text-muted-foreground">=</span>
                        <span className="bg-secondary text-foreground px-1.5 py-0.5 rounded font-semibold">
                          {formatQuantity(conversionResults.convertedQty, 4)} {selectedProduct.baseUnit.toLowerCase()}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="bg-secondary text-foreground px-1.5 py-0.5 rounded font-semibold">
                          {formatQuantity(conversionResults.convertedQty, 4)} {selectedProduct.baseUnit.toLowerCase()}
                        </span>
                        <span className="text-muted-foreground">×</span>
                        <span className="text-muted-foreground">{formatCurrency(selectedProduct.pricePerBaseUnit)}/{selectedProduct.baseUnit.toLowerCase()}</span>
                        <span className="text-muted-foreground">=</span>
                        <span className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 px-1.5 py-0.5 rounded font-bold text-sm">
                          {formatCurrency(conversionResults.totalPrice)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Step 3: Stock status audit */}
                  <div className="flex items-center justify-between border-t border-border/40 pt-2 text-left">
                    <span className="text-muted-foreground">Stock Check</span>
                    {conversionResults.hasStock ? (
                      <span className="text-emerald-500 font-semibold flex items-center gap-1">
                        <Check className="h-4 w-4" /> Available (Sufficient stock)
                      </span>
                    ) : (
                      <span className="text-destructive font-semibold flex items-center gap-1">
                        <AlertCircle className="h-4 w-4" /> Insufficient Stock!
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>

            <CardFooter className="bg-muted/10 border-t border-border/50 p-6 flex flex-col gap-3">
              <Button
                onClick={handleAddToCart}
                disabled={!conversionResults.hasStock || isNaN(calcQuantity) || calcQuantity <= 0}
                className="w-full bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-600 hover:to-violet-700 text-white cursor-pointer"
              >
                <ShoppingCart className="mr-2 h-4 w-4" />
                Add to Cart ({formatCurrency(conversionResults.totalPrice)})
              </Button>
            </CardFooter>
          </Card>
        ) : (
          <Card className="border-dashed border-2 border-border/80 bg-card/25 p-12 text-center rounded-xl flex flex-col items-center justify-center h-[380px]">
            <HelpCircle className="h-10 w-10 text-muted-foreground/50 mb-4" />
            <h3 className="font-semibold text-sm text-foreground mb-1">Pricing Calculator</h3>
            <p className="text-xs text-muted-foreground max-w-[280px]">
              Select a product card from the catalog to configure quantities, calculate unit conversions, and add to cart.
            </p>
          </Card>
        )}
      </div>
    </div>
  );
}
