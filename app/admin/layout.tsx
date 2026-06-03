import * as React from 'react';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { AdminSidebar } from './admin-sidebar';

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();

  // Route security
  if (!session) {
    redirect('/login');
  }

  if (session.role !== 'ADMIN') {
    redirect('/seller');
  }

  return (
    <div className="min-h-screen flex bg-background text-foreground transition-colors duration-300">
      {/* Sidebar Navigation */}
      <AdminSidebar sessionName={session.name} sessionEmail={session.email} />

      {/* Main dashboard content column */}
      <div className="flex-1 flex flex-col min-w-0">
        <main className="flex-1 overflow-y-auto px-4 py-8 sm:px-6 lg:px-8 max-w-7xl w-full mx-auto">
          {children}
        </main>

        {/* Footer */}
        <footer className="border-t border-border/80 bg-card py-6 text-center text-xs text-muted-foreground mt-auto">
          <p>© 2026 Quantify Admin. Premium SaaS ERP Engine. Recruiters Edition.</p>
        </footer>
      </div>
    </div>
  );
}
