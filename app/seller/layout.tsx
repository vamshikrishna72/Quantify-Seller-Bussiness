import * as React from 'react';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { ThemeToggle } from '@/components/theme-toggle';
import { Button } from '@/components/ui/button';
import { logoutAction } from '@/app/actions';
import { ShoppingBag, FileText, ClipboardList, ShieldAlert, LogOut, Sparkles } from 'lucide-react';
import Link from 'next/link';

// We can import the cart badge dynamically or just render a state-synced cart button
import { SellerHeader } from './seller-header';

export default async function SellerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();

  // Route protection fallback
  if (!session) {
    redirect('/login');
  }

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground transition-colors duration-300">
      {/* Seller Header */}
      <SellerHeader sessionName={session.name} sessionRole={session.role} />

      {/* Main Content Area */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
        {children}
      </main>

      {/* Footer */}
      <footer className="border-t border-border/80 bg-card py-6 text-center text-xs text-muted-foreground mt-auto">
        <p>© 2026 Quantify Platform. Powered by Next.js & Neon PostgreSQL. Recruiters Special Edition.</p>
      </footer>
    </div>
  );
}
