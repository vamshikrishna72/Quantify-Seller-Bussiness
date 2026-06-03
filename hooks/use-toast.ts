'use client';

import { useState, useEffect } from 'react';

export interface Toast {
  id: string;
  title: string;
  description?: string;
  variant?: 'default' | 'destructive' | 'success' | 'warning';
  duration?: number;
}

// Global list of listeners to share state across components
let listeners: Array<(toasts: Toast[]) => void> = [];
let memoryToasts: Toast[] = [];

function notifyListeners() {
  listeners.forEach((listener) => listener([...memoryToasts]));
}

export function toast(newToast: Omit<Toast, 'id'>) {
  const id = Math.random().toString(36).substring(2, 9);
  const toastWithId = { ...newToast, id };
  
  memoryToasts.push(toastWithId);
  notifyListeners();

  const duration = newToast.duration || 4000;
  if (duration !== Infinity) {
    setTimeout(() => {
      dismissToast(id);
    }, duration);
  }

  return id;
}

export function dismissToast(id: string) {
  memoryToasts = memoryToasts.filter((t) => t.id !== id);
  notifyListeners();
}

export function useToast() {
  const [toasts, setToasts] = useState<Toast[]>([]);

  useEffect(() => {
    setToasts(memoryToasts);
    
    const listener = (newToasts: Toast[]) => {
      setToasts(newToasts);
    };

    listeners.push(listener);

    return () => {
      listeners = listeners.filter((l) => l !== listener);
    };
  }, []);

  return {
    toasts,
    toast,
    dismiss: dismissToast,
  };
}
