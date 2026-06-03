'use client';

import * as React from 'react';
import { useToast, Toast, dismissToast } from '@/hooks/use-toast';
import { X, CheckCircle, AlertTriangle, AlertCircle, Info } from 'lucide-react';
import { cn } from '@/lib/utils';

export function Toaster() {
  const { toasts } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-0 right-0 z-100 flex max-h-screen w-full flex-col-reverse p-4 sm:bottom-0 sm:right-0 sm:top-auto sm:flex-col md:max-w-[420px]">
      <div className="flex flex-col gap-2">
        {toasts.map((t) => (
          <ToastCard key={t.id} toast={t} />
        ))}
      </div>
    </div>
  );
}

function ToastCard({ toast: t }: { toast: Toast }) {
  return (
    <div
      className={cn(
        'group pointer-events-auto relative flex w-full items-center justify-between space-x-4 overflow-hidden rounded-lg border p-4 pr-8 shadow-lg transition-all duration-300 animate-in slide-in-from-bottom-5 sm:slide-in-from-right-5',
        t.variant === 'destructive' && 'border-destructive/30 bg-destructive/10 dark:bg-red-950/40 text-rose-500',
        t.variant === 'success' && 'border-emerald-500/30 bg-emerald-500/10 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400',
        t.variant === 'warning' && 'border-amber-500/30 bg-amber-500/10 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400',
        (!t.variant || t.variant === 'default') && 'border-border bg-card text-foreground glass-panel'
      )}
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5 shrink-0">
          {t.variant === 'success' && <CheckCircle className="h-5 w-5" />}
          {t.variant === 'destructive' && <AlertCircle className="h-5 w-5" />}
          {t.variant === 'warning' && <AlertTriangle className="h-5 w-5" />}
          {(!t.variant || t.variant === 'default') && <Info className="h-5 w-5 text-indigo-500" />}
        </div>
        <div className="grid gap-1">
          <h4 className="text-sm font-semibold leading-none">{t.title}</h4>
          {t.description && (
            <p className="text-xs opacity-90 leading-normal">{t.description}</p>
          )}
        </div>
      </div>
      <button
        onClick={() => dismissToast(t.id)}
        className="absolute right-2 top-2 rounded-md p-1 text-foreground/50 opacity-0 transition-opacity hover:text-foreground group-hover:opacity-100 cursor-pointer"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
