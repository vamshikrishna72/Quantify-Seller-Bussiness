'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { useCart } from '@/hooks/use-cart';
import { logoutAction } from '@/app/actions';
import { ThemeToggle } from '@/components/theme-toggle';
import { ShoppingBag, FileText, ClipboardList, LogOut, Package, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';

interface SellerHeaderProps {
  sessionName: string;
  sessionRole: string;
}

export function SellerHeader({ sessionName, sessionRole }: SellerHeaderProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { cart } = useCart();
  const { toast } = useToast();
  const [isLoggingOut, setIsLoggingOut] = React.useState(false);

  const cartItemsCount = cart.length;

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logoutAction();
      toast({
        title: 'Logged Out',
        description: 'You have been safely signed out of your session.',
        variant: 'default',
      });
      router.refresh();
      router.push('/login');
    } catch (e) {
      toast({
        title: 'Logout failed',
        description: 'Failed to terminate session.',
        variant: 'destructive',
      });
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/80 bg-background/80 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Branding */}
        <div className="flex items-center space-x-8">
          <Link href="/seller" className="flex items-center space-x-2 group">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-indigo-500 to-violet-500 flex items-center justify-center shadow-md shadow-indigo-500/10 group-hover:scale-105 transition-all">
              <Package className="h-4 w-4 text-white" />
            </div>
            <span className="font-bold tracking-tight text-foreground flex items-center gap-1">
              Quantify <Badge variant="secondary" className="px-1.5 py-0 text-[9px] bg-indigo-500/10 text-indigo-500 font-semibold border-none">Seller</Badge>
            </span>
          </Link>

          {/* Navigation Links */}
          <nav className="hidden md:flex items-center space-x-1 text-sm font-medium">
            <Link
              href="/seller"
              className={`px-3 py-2 rounded-md transition-colors ${
                pathname === '/seller'
                  ? 'bg-secondary text-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Catalog
            </Link>
            <Link
              href="/seller/quotations"
              className={`px-3 py-2 rounded-md transition-colors ${
                pathname.startsWith('/seller/quotations')
                  ? 'bg-secondary text-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <span className="flex items-center gap-1.5">
                <FileText className="h-4 w-4" />
                Quotations
              </span>
            </Link>
            <Link
              href="/seller/orders"
              className={`px-3 py-2 rounded-md transition-colors ${
                pathname.startsWith('/seller/orders')
                  ? 'bg-secondary text-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <span className="flex items-center gap-1.5">
                <ClipboardList className="h-4 w-4" />
                Orders
              </span>
            </Link>
          </nav>
        </div>

        {/* User profile actions */}
        <div className="flex items-center space-x-4">
          {/* User Badge */}
          <div className="hidden sm:flex flex-col items-end text-xs">
            <span className="font-semibold text-foreground">{sessionName}</span>
            <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-bold">
              {sessionRole.toLowerCase()} portal
            </span>
          </div>

          <div className="h-4 w-[1px] bg-border/80 hidden sm:block" />

          {/* Theme & Actions */}
          <ThemeToggle />

          {/* Cart Icon Link */}
          <Link href="/seller/checkout" className="relative group">
            <Button variant="ghost" size="icon" className="rounded-full w-9 h-9 hover:bg-muted/80 text-muted-foreground hover:text-foreground cursor-pointer">
              <ShoppingBag className="h-4 w-4" />
              {cartItemsCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[9px] font-bold text-white shadow-sm ring-2 ring-background animate-pulse">
                  {cartItemsCount}
                </span>
              )}
            </Button>
          </Link>

          {/* Logout */}
          <Button
            variant="ghost"
            size="icon"
            onClick={handleLogout}
            disabled={isLoggingOut}
            className="rounded-full w-9 h-9 text-muted-foreground hover:text-destructive cursor-pointer"
            title="Sign Out"
          >
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </header>
  );
}
