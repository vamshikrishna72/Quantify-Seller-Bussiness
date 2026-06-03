'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { logoutAction } from '@/app/actions';
import { ThemeToggle } from '@/components/theme-toggle';
import { useToast } from '@/hooks/use-toast';
import {
  LayoutDashboard,
  PackageCheck,
  FolderLock,
  History,
  FileSpreadsheet,
  ExternalLink,
  LogOut,
  Shield,
  Sparkles,
  Menu,
  X
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface AdminSidebarProps {
  sessionName: string;
  sessionEmail: string;
}

export function AdminSidebar({ sessionName, sessionEmail }: AdminSidebarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { toast } = useToast();
  const [isPending, setIsPending] = React.useState(false);
  const [isOpen, setIsOpen] = React.useState(false); // Mobile drawer toggle

  const handleLogout = async () => {
    setIsPending(true);
    try {
      await logoutAction();
      toast({
        title: 'Logged Out',
        description: 'Signed out of Admin session.',
        variant: 'default',
      });
      router.refresh();
      router.push('/login');
    } catch (e) {
      toast({
        title: 'Logout failed',
        description: 'Failed to sign out.',
        variant: 'destructive',
      });
    } finally {
      setIsPending(false);
    }
  };

  const navLinks = [
    { name: 'Overview', href: '/admin', icon: LayoutDashboard },
    { name: 'Products', href: '/admin/products', icon: FolderLock },
    { name: 'Inventory Logs', href: '/admin/inventory', icon: History },
    { name: 'Orders & Quotes', href: '/admin/transactions', icon: FileSpreadsheet },
  ];

  return (
    <>
      {/* Mobile Menu Toggle Button */}
      <div className="fixed top-4 left-4 z-50 md:hidden">
        <Button
          variant="outline"
          size="icon"
          onClick={() => setIsOpen(!isOpen)}
          className="rounded-lg bg-background/80 backdrop-blur"
        >
          {isOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </Button>
      </div>

      {/* Sidebar Core Shell */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 border-r border-border/80 bg-card p-6 flex flex-col justify-between transition-transform duration-300 md:translate-x-0 md:relative ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="space-y-6">
          {/* Logo & Branding */}
          <div className="flex items-center justify-between">
            <Link href="/admin" className="flex items-center space-x-2.5">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-indigo-500 to-violet-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
                <Shield className="h-4 w-4 text-white" />
              </div>
              <span className="font-extrabold tracking-tight text-foreground flex items-center gap-1.5">
                Quantify <Badge variant="secondary" className="px-1.5 py-0 text-[8px] bg-violet-500/10 text-violet-500 font-black border-none">Admin</Badge>
              </span>
            </Link>
          </div>

          <hr className="border-border/60" />

          {/* Navigation Links */}
          <nav className="space-y-1.5 text-left">
            <span className="text-[9px] font-black text-muted-foreground uppercase tracking-wider block mb-2 px-3">
              Management Workspace
            </span>
            {navLinks.map((link) => {
              const Icon = link.icon;
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.name}
                  href={link.href}
                  onClick={() => setIsOpen(false)}
                  className={`flex items-center space-x-3 px-3 py-2 rounded-lg text-sm font-semibold transition-all duration-150 ${
                    isActive
                      ? 'bg-primary text-primary-foreground shadow-sm shadow-indigo-500/10'
                      : 'text-muted-foreground hover:bg-muted/80 hover:text-foreground'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{link.name}</span>
                </Link>
              );
            })}
          </nav>

          <hr className="border-border/60" />

          {/* Switch Portal Shortcut */}
          <div className="space-y-1.5 text-left">
            <span className="text-[9px] font-black text-muted-foreground uppercase tracking-wider block mb-2 px-3">
              Shortcuts
            </span>
            <Link
              href="/seller"
              className="flex items-center justify-between px-3 py-2 rounded-lg text-sm font-semibold text-muted-foreground hover:bg-muted/80 hover:text-foreground transition-all"
            >
              <span className="flex items-center space-x-3">
                <PackageCheck className="h-4 w-4" />
                <span>Seller View</span>
              </span>
              <ExternalLink className="h-3 w-3" />
            </Link>
          </div>
        </div>

        {/* User profile section at the bottom */}
        <div className="space-y-4">
          <div className="flex items-center justify-between bg-muted/40 border border-border/40 p-3 rounded-xl text-left">
            <div className="min-w-0 pr-2">
              <div className="text-xs font-bold text-foreground truncate">{sessionName}</div>
              <div className="text-[9px] text-muted-foreground truncate">{sessionEmail}</div>
            </div>
            <ThemeToggle />
          </div>

          <Button
            variant="ghost"
            onClick={handleLogout}
            disabled={isPending}
            className="w-full text-left justify-start text-muted-foreground hover:text-destructive hover:bg-destructive/5 rounded-lg cursor-pointer"
          >
            <LogOut className="h-4 w-4 mr-3 shrink-0" />
            Sign Out
          </Button>
        </div>
      </aside>

      {/* Mobile Backdrop overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 backdrop-blur-sm md:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}
    </>
  );
}
