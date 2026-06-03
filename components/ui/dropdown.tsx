'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

interface DropdownProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

const DropdownContext = React.createContext<{
  open: boolean;
  setOpen: (open: boolean) => void;
  align?: 'left' | 'right';
}>({ open: false, setOpen: () => {}, align: 'right' });

function Dropdown({ children, align = 'right', className, ...props }: DropdownProps & { align?: 'left' | 'right' }) {
  const [open, setOpen] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);

  // Close when clicking outside
  React.useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  return (
    <DropdownContext.Provider value={{ open, setOpen, align }}>
      <div
        ref={containerRef}
        className={cn('relative inline-block text-left', className)}
        {...props}
      >
        {children}
      </div>
    </DropdownContext.Provider>
  );
}

function DropdownTrigger({ children, className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  const { open, setOpen } = React.useContext(DropdownContext);
  return (
    <div
      onClick={() => setOpen(!open)}
      className={cn('cursor-pointer inline-flex w-full', className)}
      {...props}
    >
      {children}
    </div>
  );
}

interface DropdownMenuProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

function DropdownMenu({ children, className, ...props }: DropdownMenuProps) {
  const { open, align, setOpen } = React.useContext(DropdownContext);
  if (!open) return null;

  return (
    <div
      onClick={() => setOpen(false)}
      className={cn(
        'absolute z-50 mt-2 w-56 rounded-md border border-border bg-card p-1 shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none animate-in fade-in-50 slide-in-from-top-1 dark:bg-zinc-950',
        align === 'right' ? 'right-0' : 'left-0',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

interface DropdownItemProps extends React.HTMLAttributes<HTMLButtonElement> {
  disabled?: boolean;
}

function DropdownItem({ children, className, disabled, onClick, ...props }: DropdownItemProps) {
  return (
    <button
      disabled={disabled}
      onClick={(e) => {
        if (disabled) return;
        if (onClick) onClick(e);
      }}
      className={cn(
        'flex w-full items-center rounded-sm px-2 py-1.5 text-sm outline-none transition-colors hover:bg-accent hover:text-accent-foreground disabled:pointer-events-none disabled:opacity-50 text-left cursor-pointer',
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export { Dropdown, DropdownTrigger, DropdownMenu, DropdownItem };
