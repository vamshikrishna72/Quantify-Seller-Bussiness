'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Search, Command, LogOut, LayoutDashboard, FolderLock, History, FileSpreadsheet, Package, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

interface CommandItem {
  id: string;
  name: string;
  category: 'Navigation' | 'Products' | 'Actions';
  action: () => void;
  icon?: any;
  shortcut?: string;
}

export function CommandPalette() {
  const router = useRouter();
  const [isOpen, setIsOpen] = React.useState(false);
  const [search, setSearch] = React.useState('');
  const [products, setProducts] = React.useState<any[]>([]);
  const [selectedIndex, setSelectedIndex] = React.useState(0);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const listRef = React.useRef<HTMLDivElement>(null);

  // Toggle palette on Ctrl+K / Cmd+K
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Fetch products for searching
  React.useEffect(() => {
    if (!isOpen) return;

    const fetchProducts = async () => {
      try {
        const res = await fetch('/api/products');
        const data = await res.json();
        if (data.success) {
          setProducts(data.products || []);
        }
      } catch (err) {
        console.error('Failed to load products for command palette', err);
      }
    };

    fetchProducts();
    setSearch('');
    setSelectedIndex(0);
    // Focus input after opening
    setTimeout(() => inputRef.current?.focus(), 50);
  }, [isOpen]);

  // Handle keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % filteredItems.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + filteredItems.length) % filteredItems.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredItems[selectedIndex]) {
        filteredItems[selectedIndex].action();
      }
    }
  };

  // Scroll active item into view
  React.useEffect(() => {
    const activeEl = listRef.current?.children[selectedIndex] as HTMLElement;
    if (activeEl && listRef.current) {
      const list = listRef.current;
      const elTop = activeEl.offsetTop;
      const elHeight = activeEl.offsetHeight;
      const listHeight = list.offsetHeight;
      const listScroll = list.scrollTop;

      if (elTop < listScroll) {
        list.scrollTop = elTop;
      } else if (elTop + elHeight > listScroll + listHeight) {
        list.scrollTop = elTop + elHeight - listHeight;
      }
    }
  }, [selectedIndex]);

  // Command items definitions
  const commandItems = React.useMemo(() => {
    const items: CommandItem[] = [
      // Navigation
      { id: 'nav-seller', name: 'Go to Catalog (Seller View)', category: 'Navigation', icon: Package, action: () => { router.push('/seller'); setIsOpen(false); } },
      { id: 'nav-checkout', name: 'Go to Checkout / Cart', category: 'Navigation', icon: Sparkles, action: () => { router.push('/seller/checkout'); setIsOpen(false); } },
      { id: 'nav-quotes', name: 'Go to Quotations List', category: 'Navigation', icon: FileSpreadsheet, action: () => { router.push('/seller/quotations'); setIsOpen(false); } },
      { id: 'nav-orders', name: 'Go to Order History', category: 'Navigation', icon: History, action: () => { router.push('/seller/orders'); setIsOpen(false); } },
      { id: 'nav-admin-over', name: 'Go to Admin Overview', category: 'Navigation', icon: LayoutDashboard, action: () => { router.push('/admin'); setIsOpen(false); } },
      { id: 'nav-admin-prod', name: 'Go to Product Management', category: 'Navigation', icon: FolderLock, action: () => { router.push('/admin/products'); setIsOpen(false); } },
      { id: 'nav-admin-inv', name: 'Go to Inventory Audit Logs', category: 'Navigation', icon: History, action: () => { router.push('/admin/inventory'); setIsOpen(false); } },
      { id: 'nav-admin-trans', name: 'Go to Orders & Quotations Manager', category: 'Navigation', icon: FileSpreadsheet, action: () => { router.push('/admin/transactions'); setIsOpen(false); } },
      // Actions
      { id: 'act-logout', name: 'Sign Out of Session', category: 'Actions', icon: LogOut, action: () => {
        // Trigger click on logout button or call api
        import('@/app/actions').then((actions) => {
          actions.logoutAction().then(() => {
            router.refresh();
            router.push('/login');
            setIsOpen(false);
          });
        });
      } },
    ];

    // Products results
    products.forEach((p) => {
      items.push({
        id: `prod-${p.id}`,
        name: `Inspect Product: ${p.name} (${p.sku})`,
        category: 'Products',
        icon: Package,
        action: () => {
          // If in admin view, navigate to products CRUD, if in seller, catalog
          router.push('/seller');
          toastProductInspection(p.name);
          setIsOpen(false);
        },
      });
    });

    return items;
  }, [products, router]);

  const toastProductInspection = (name: string) => {
    // Show details via global toast
    import('@/hooks/use-toast').then((toastModule) => {
      toastModule.toast({
        title: 'Quick Search Result',
        description: `Selected "${name}" from Command Palette. Scroll/inspect card details.`,
        variant: 'default',
      });
    });
  };

  const filteredItems = React.useMemo(() => {
    if (!search.trim()) return commandItems.slice(0, 7); // Show navigation links by default
    const query = search.toLowerCase();
    return commandItems.filter(
      (item) =>
        item.name.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query)
    );
  }, [commandItems, search]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-100 flex items-start justify-center p-4 pt-[15vh]">
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsOpen(false)} />

      {/* Palette Container */}
      <div
        onKeyDown={handleKeyDown}
        className="relative z-50 w-full max-w-lg rounded-xl border border-zinc-800 bg-zinc-950/95 text-zinc-200 shadow-2xl overflow-hidden glass-panel"
      >
        {/* Search header */}
        <div className="flex items-center border-b border-zinc-850 px-4 h-12">
          <Search className="h-4 w-4 text-zinc-500 mr-3" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Type a command or search products..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setSelectedIndex(0);
            }}
            className="flex-1 bg-transparent border-0 text-sm placeholder:text-zinc-500 focus:outline-none focus:ring-0 text-white"
          />
          <div className="hidden sm:flex items-center gap-1">
            <span className="text-[10px] text-zinc-500 border border-zinc-800 bg-zinc-900/50 rounded px-1.5 py-0.5">ESC</span>
          </div>
        </div>

        {/* Results list */}
        <div
          ref={listRef}
          className="max-h-[300px] overflow-y-auto p-2 space-y-0.5"
        >
          {filteredItems.length > 0 ? (
            filteredItems.map((item, idx) => {
              const Icon = item.icon || Command;
              const isSelected = selectedIndex === idx;
              return (
                <button
                  key={item.id}
                  onClick={item.action}
                  className={cn(
                    'w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold text-left transition-all cursor-pointer',
                    isSelected
                      ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/10'
                      : 'text-zinc-400 hover:bg-zinc-900 hover:text-white'
                  )}
                >
                  <div className="flex items-center space-x-3 truncate">
                    <Icon className={cn('h-4 w-4 shrink-0', isSelected ? 'text-white' : 'text-zinc-500')} />
                    <span className="truncate">{item.name}</span>
                  </div>
                  <span
                    className={cn(
                      'text-[9px] uppercase tracking-wider font-bold px-1.5 py-0.5 rounded',
                      isSelected
                        ? 'bg-indigo-700 text-white'
                        : 'bg-zinc-900 text-zinc-500 border border-zinc-800'
                    )}
                  >
                    {item.category}
                  </span>
                </button>
              );
            })
          ) : (
            <div className="py-8 text-center text-xs text-zinc-500">
              No matching commands or products found.
            </div>
          )}
        </div>

        {/* Keyboard instructions footer */}
        <div className="flex items-center justify-between border-t border-zinc-850 px-4 py-2 text-[10px] text-zinc-500 bg-zinc-950">
          <div className="flex items-center gap-2">
            <span>Use <kbd>↑</kbd><kbd>↓</kbd> to navigate</span>
            <span>•</span>
            <span><kbd>↵</kbd> to select</span>
          </div>
          <span className="flex items-center gap-1 text-[9px] text-indigo-400 font-bold uppercase">
            <Command className="h-3 w-3" /> Command Center
          </span>
        </div>
      </div>
    </div>
  );
}
