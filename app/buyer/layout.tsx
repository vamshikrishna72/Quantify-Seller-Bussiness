import * as React from 'react';
import { getSession } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { Shield, LogOut, User, Sparkles } from 'lucide-react';
import { logoutAction } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

export default async function BuyerLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();

  if (!session || session.role !== 'BUYER') {
    redirect('/login');
  }

  async function handleLogout() {
    'use server';
    await logoutAction();
    redirect('/login');
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-foreground flex flex-col font-sans">
      {/* Premium Glassmorphic Header */}
      <header className="sticky top-0 z-50 w-full border-b border-border/60 bg-background/60 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-tr from-indigo-500 to-emerald-500 flex items-center justify-center shadow shadow-indigo-500/10">
              <Shield className="h-4.5 w-4.5 text-white" />
            </div>
            <div className="text-left">
              <span className="font-bold text-sm tracking-tight text-white block">Quantify</span>
              <span className="text-[10px] text-zinc-400 font-medium block -mt-1 flex items-center gap-1">
                Client Portal <Badge variant="outline" className="text-[8px] px-1 py-0 border-emerald-500/30 text-emerald-500 font-mono">B2B Buyer</Badge>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* User profile */}
            <div className="flex items-center gap-2 text-right">
              <div className="hidden sm:block">
                <div className="text-xs font-semibold text-white">{session.name}</div>
                <div className="text-[9px] text-zinc-400 font-mono">{session.email}</div>
              </div>
              <div className="w-8 h-8 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center text-zinc-300">
                <User className="h-4 w-4" />
              </div>
            </div>

            {/* Logout Form */}
            <form action={handleLogout}>
              <Button
                type="submit"
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-zinc-400 hover:text-rose-400 rounded-full cursor-pointer"
                title="Log Out"
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </form>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl mx-auto px-4 py-8 w-full">
        {children}
      </main>
    </div>
  );
}
