'use client';

import * as React from 'react';
import { useToast } from '@/hooks/use-toast';
import {
  createProductAction,
  updateProductAction,
  deleteProductAction,
  createCategoryAction
} from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { formatCurrency, formatQuantity } from '@/lib/pricing';
import { Search, Plus, Edit2, Trash2, FolderPlus, Scale, Droplet, Layers, AlertTriangle, Check, Loader2 } from 'lucide-react';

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

interface ProductsManagerProps {
  products: Product[];
  categories: Category[];
}

export function ProductsManager({ products: initialProducts, categories: initialCategories }: ProductsManagerProps) {
  const { toast } = useToast();
  const [products, setProducts] = React.useState<Product[]>(initialProducts);
  const [categories, setCategories] = React.useState<Category[]>(initialCategories);

  // Sync state with parent server component revalidations
  React.useEffect(() => {
    setProducts(initialProducts);
  }, [initialProducts]);

  React.useEffect(() => {
    setCategories(initialCategories);
  }, [initialCategories]);

  // UI state
  const [search, setSearch] = React.useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = React.useState('ALL');
  const [isPending, setIsPending] = React.useState(false);

  // Dialog states
  const [isCreateOpen, setIsCreateOpen] = React.useState(false);
  const [isEditOpen, setIsEditOpen] = React.useState(false);
  const [isCategoryOpen, setIsCategoryOpen] = React.useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = React.useState(false);
  const [activeProduct, setActiveProduct] = React.useState<Product | null>(null);

  // Create product form states
  const [pName, setPName] = React.useState('');
  const [pSku, setPSku] = React.useState('');
  const [pDescription, setPDescription] = React.useState('');
  const [pCategoryId, setPCategoryId] = React.useState('');
  const [pBaseUnit, setPBaseUnit] = React.useState<'G' | 'ML' | 'UNIT'>('G');
  const [pPrice, setPPrice] = React.useState(0);
  const [pStock, setPStock] = React.useState(0);
  const [pLimit, setPLimit] = React.useState(100);

  // Edit product form states
  const [eName, setEName] = React.useState('');
  const [eSku, setESku] = React.useState('');
  const [eDescription, setEDescription] = React.useState('');
  const [eCategoryId, setECategoryId] = React.useState('');
  const [ePrice, setEPrice] = React.useState(0);
  const [eLimit, setELimit] = React.useState(100);

  // Category form state
  const [catName, setCatName] = React.useState('');

  // Sync edit form on selection
  React.useEffect(() => {
    if (activeProduct) {
      setEName(activeProduct.name);
      setESku(activeProduct.sku);
      setEDescription(activeProduct.description || '');
      setECategoryId(activeProduct.categoryId);
      setEPrice(Number(activeProduct.pricePerBaseUnit));
      setELimit(Number(activeProduct.lowStockLimit));
    }
  }, [activeProduct]);

  // Filtering
  const filteredProducts = React.useMemo(() => {
    return products.filter((p) => {
      const matchSearch =
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.sku.toLowerCase().includes(search.toLowerCase());
      const matchCat = selectedCategoryFilter === 'ALL' || p.categoryId === selectedCategoryFilter;
      return matchSearch && matchCat;
    });
  }, [products, search, selectedCategoryFilter]);

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pName || !pSku || !pCategoryId) {
      toast({ title: 'Validation error', description: 'Please fill in all required fields.', variant: 'destructive' });
      return;
    }

    setIsPending(true);
    try {
      const result = await createProductAction({
        name: pName,
        sku: pSku,
        description: pDescription || undefined,
        categoryId: pCategoryId,
        baseUnit: pBaseUnit,
        pricePerBaseUnit: Number(pPrice),
        stockQuantity: Number(pStock),
        lowStockLimit: Number(pLimit),
      });

      if (result.success) {
        toast({ title: 'Product Created', description: `Successfully created "${pName}".`, variant: 'success' });
        
        // Reset form
        setPName('');
        setPSku('');
        setPDescription('');
        setPCategoryId('');
        setPPrice(0);
        setPStock(0);
        setPLimit(100);
        setIsCreateOpen(false);
        
        // Refresh local cache via reload logic or window refresh
        window.location.reload();
      } else {
        toast({ title: 'Failed to create product', description: result.error || 'Server error occurred.', variant: 'destructive' });
      }
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    } finally {
      setIsPending(false);
    }
  };

  const handleEditProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProduct || !eName || !eSku || !eCategoryId) return;

    setIsPending(true);
    try {
      const result = await updateProductAction(activeProduct.id, {
        name: eName,
        sku: eSku,
        description: eDescription || undefined,
        categoryId: eCategoryId,
        pricePerBaseUnit: Number(ePrice),
        lowStockLimit: Number(eLimit),
      });

      if (result.success) {
        toast({ title: 'Product Updated', description: `Successfully updated "${eName}".`, variant: 'success' });
        setIsEditOpen(false);
        window.location.reload();
      } else {
        toast({ title: 'Failed to update product', description: result.error || 'Server error occurred.', variant: 'destructive' });
      }
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    } finally {
      setIsPending(false);
    }
  };

  const handleDeleteProduct = async () => {
    if (!activeProduct) return;
    setIsPending(true);
    try {
      const result = await deleteProductAction(activeProduct.id);
      if (result.success) {
        toast({ title: 'Product Deleted', description: 'Product removed from database.', variant: 'success' });
        setIsDeleteOpen(false);
        window.location.reload();
      } else {
        toast({ title: 'Deletion Failed', description: result.error || 'Server error.', variant: 'destructive' });
      }
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    } finally {
      setIsPending(false);
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName || !catName.trim()) return;

    setIsPending(true);
    try {
      const result = await createCategoryAction(catName);
      if (result.success) {
        toast({ title: 'Category Created', description: `Successfully added category "${catName}".`, variant: 'success' });
        setCatName('');
        setIsCategoryOpen(false);
        window.location.reload();
      } else {
        toast({ title: 'Failed to add category', description: result.error || 'Server error.', variant: 'destructive' });
      }
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    } finally {
      setIsPending(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Search and control card */}
      <Card className="border-border bg-card/40 backdrop-blur-md">
        <CardContent className="p-4 flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="relative w-full md:max-w-sm">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search name or SKU..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 bg-background/50 border-border/80"
            />
          </div>

          <div className="flex flex-wrap gap-2 w-full md:w-auto">
            {/* Category Filter */}
            <select
              value={selectedCategoryFilter}
              onChange={(e) => setSelectedCategoryFilter(e.target.value)}
              className="h-9 rounded-md border border-border bg-background/50 px-3 py-1 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
            >
              <option value="ALL">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            {/* Action Dialog buttons */}
            <Button
              onClick={() => setIsCategoryOpen(true)}
              variant="outline"
              className="h-9 cursor-pointer"
            >
              <FolderPlus className="mr-1.5 h-4 w-4" /> Add Category
            </Button>
            <Button
              onClick={() => setIsCreateOpen(true)}
              className="h-9 bg-primary text-primary-foreground hover:bg-primary/95 cursor-pointer shadow shadow-indigo-500/10"
            >
              <Plus className="mr-1.5 h-4 w-4" /> Create Product
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Products list table */}
      <Card className="border-border bg-card/60 backdrop-blur-md overflow-hidden">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm text-foreground">
              <thead className="bg-muted/40 border-b border-border/80 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="p-4">SKU</th>
                  <th className="p-4">Name</th>
                  <th className="p-4">Category</th>
                  <th className="p-4">Unit Type</th>
                  <th className="p-4">Base Price</th>
                  <th className="p-4">Stock Level</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {filteredProducts.length > 0 ? (
                  filteredProducts.map((p) => {
                    const isLow = Number(p.stockQuantity) <= Number(p.lowStockLimit);
                    return (
                      <tr key={p.id} className="hover:bg-muted/10 transition duration-150">
                        <td className="p-4 font-mono font-semibold text-xs text-indigo-500">{p.sku}</td>
                        <td className="p-4 font-semibold text-foreground">{p.name}</td>
                        <td className="p-4">
                          <Badge variant="secondary" className="font-semibold text-xs border border-border/60">
                            {p.category?.name || 'Unassigned'}
                          </Badge>
                        </td>
                        <td className="p-4 font-semibold">
                          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            {p.baseUnit === 'G' && <><Scale className="h-3.5 w-3.5" /> Weight (g)</>}
                            {p.baseUnit === 'ML' && <><Droplet className="h-3.5 w-3.5" /> Volume (mL)</>}
                            {p.baseUnit === 'UNIT' && <><Layers className="h-3.5 w-3.5" /> Count (units)</>}
                          </span>
                        </td>
                        <td className="p-4 font-mono font-bold">{formatCurrency(p.pricePerBaseUnit)}/{p.baseUnit.toLowerCase()}</td>
                        <td className="p-4 font-mono">
                          <div className="flex items-center gap-2">
                            <span className={isLow ? 'text-rose-500 font-bold' : 'font-semibold text-foreground'}>
                              {formatQuantity(p.stockQuantity, 1)} {p.baseUnit.toLowerCase()}
                            </span>
                            {isLow && (
                              <Badge variant="warning" className="px-1 text-[8px] animate-pulse">
                                <AlertTriangle className="h-2 w-2 mr-0.5" /> Low
                              </Badge>
                            )}
                          </div>
                        </td>
                        <td className="p-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => {
                                setActiveProduct(p);
                                setIsEditOpen(true);
                              }}
                              className="rounded-full w-8 h-8 text-muted-foreground hover:text-foreground cursor-pointer"
                              title="Edit product info"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => {
                                setActiveProduct(p);
                                setIsDeleteOpen(true);
                              }}
                              className="rounded-full w-8 h-8 text-muted-foreground hover:text-destructive cursor-pointer"
                              title="Delete product"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-muted-foreground">
                      No products found. Add a new category or product to get started.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* DIALOG 1: Create Product */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-left font-bold text-lg">Create Product SKU</DialogTitle>
            <DialogDescription className="text-left text-xs">Add a new item to your catalog.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateProduct}>
            <div className="space-y-4 my-4 text-left text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground">Product Name *</label>
                  <Input value={pName} onChange={(e) => setPName(e.target.value)} required />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground">SKU Number *</label>
                  <Input value={pSku} onChange={(e) => setPSku(e.target.value)} required placeholder="e.g. GRA-RICE-002" />
                </div>
              </div>
              <div className="space-y-1">
                <label className="font-bold text-muted-foreground">Description</label>
                <Input value={pDescription} onChange={(e) => setPDescription(e.target.value)} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground">Category *</label>
                  <select
                    value={pCategoryId}
                    onChange={(e) => setPCategoryId(e.target.value)}
                    required
                    className="flex h-9 w-full rounded-md border border-input bg-background/80 px-3 py-1 text-sm shadow-sm transition-colors focus:outline-none"
                  >
                    <option value="">Select category...</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground">Base Storage Unit *</label>
                  <select
                    value={pBaseUnit}
                    onChange={(e) => setPBaseUnit(e.target.value as any)}
                    required
                    className="flex h-9 w-full rounded-md border border-input bg-background/80 px-3 py-1 text-sm shadow-sm transition-colors focus:outline-none"
                  >
                    <option value="G">Weight (Grams - g)</option>
                    <option value="ML">Volume (Milliliters - mL)</option>
                    <option value="UNIT">Count (Pieces - units)</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground">Price/Base Unit *</label>
                  <Input type="number" step="any" min="0" value={pPrice} onChange={(e) => setPPrice(parseFloat(e.target.value))} required />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground">Initial Stock *</label>
                  <Input type="number" step="any" min="0" value={pStock} onChange={(e) => setPStock(parseFloat(e.target.value))} required />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground">Stock Warning Limit</label>
                  <Input type="number" step="any" min="0" value={pLimit} onChange={(e) => setPLimit(parseFloat(e.target.value))} />
                </div>
              </div>
            </div>
            <DialogFooter className="border-t border-border/40 pt-4 flex gap-2">
              <Button type="submit" disabled={isPending} className="bg-primary text-white cursor-pointer">
                {isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Save Product
              </Button>
              <Button type="button" variant="ghost" onClick={() => setIsCreateOpen(false)} className="cursor-pointer">Cancel</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* DIALOG 2: Edit Product */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-left font-bold text-lg">Edit Catalog Product</DialogTitle>
            <DialogDescription className="text-left text-xs">Modify parameters for "{activeProduct?.name}".</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleEditProduct}>
            <div className="space-y-4 my-4 text-left text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground">Product Name *</label>
                  <Input value={eName} onChange={(e) => setEName(e.target.value)} required />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground">SKU Number *</label>
                  <Input value={eSku} onChange={(e) => setESku(e.target.value)} required />
                </div>
              </div>
              <div className="space-y-1">
                <label className="font-bold text-muted-foreground">Description</label>
                <Input value={eDescription} onChange={(e) => setEDescription(e.target.value)} />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="space-y-1 col-span-1">
                  <label className="font-bold text-muted-foreground">Category *</label>
                  <select
                    value={eCategoryId}
                    onChange={(e) => setECategoryId(e.target.value)}
                    required
                    className="flex h-9 w-full rounded-md border border-input bg-background/80 px-3 py-1 text-sm shadow-sm transition-colors focus:outline-none"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground">Price/Base Unit *</label>
                  <Input type="number" step="any" min="0" value={ePrice} onChange={(e) => setEPrice(parseFloat(e.target.value))} required />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground">Stock Warning Limit</label>
                  <Input type="number" step="any" min="0" value={eLimit} onChange={(e) => setELimit(parseFloat(e.target.value))} />
                </div>
              </div>
            </div>
            <DialogFooter className="border-t border-border/40 pt-4 flex gap-2">
              <Button type="submit" disabled={isPending} className="bg-primary text-white cursor-pointer">
                {isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Save Changes
              </Button>
              <Button type="button" variant="ghost" onClick={() => setIsEditOpen(false)} className="cursor-pointer">Cancel</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* DIALOG 3: Create Category */}
      <Dialog open={isCategoryOpen} onOpenChange={setIsCategoryOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-left font-bold text-lg">Add New Category</DialogTitle>
            <DialogDescription className="text-left text-xs">Define a new category segment for product groupings.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateCategory}>
            <div className="space-y-2 my-4 text-left text-xs">
              <label className="font-bold text-muted-foreground">Category Name *</label>
              <Input value={catName} onChange={(e) => setCatName(e.target.value)} required placeholder="e.g. Grains & Pantry" />
            </div>
            <DialogFooter className="border-t border-border/40 pt-4 flex gap-2">
              <Button type="submit" disabled={isPending} className="bg-primary text-white cursor-pointer">
                Save Category
              </Button>
              <Button type="button" variant="ghost" onClick={() => setIsCategoryOpen(false)} className="cursor-pointer">Cancel</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* DIALOG 4: Delete Product Confirmation */}
      <Dialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-left font-bold text-lg text-rose-500">Delete Product</DialogTitle>
            <DialogDescription className="text-left text-xs">
              Are you sure you want to delete product "<strong>{activeProduct?.name}</strong>" ({activeProduct?.sku})?
              This will erase all related stock records and logs. This action is irreversible.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="pt-4 flex gap-2">
            <Button onClick={handleDeleteProduct} disabled={isPending} variant="destructive" className="cursor-pointer">
              {isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Yes, Delete Product
            </Button>
            <Button variant="ghost" onClick={() => setIsDeleteOpen(false)} className="cursor-pointer">Cancel</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
