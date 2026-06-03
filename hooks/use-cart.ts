'use client';

import { useState, useEffect } from 'react';
import { Decimal } from 'decimal.js';
import { getConversionFactor, convertToInternalQuantity, calculateTotalPrice } from '@/lib/pricing';

export interface CartItem {
  productId: string;
  sku: string;
  name: string;
  baseUnit: 'G' | 'ML' | 'UNIT';
  pricePerBaseUnit: number;
  enteredQuantity: number;
  enteredUnit: string;
  conversionFactor: number;
  convertedQuantity: number;
  calculatedAmount: number;
  stockQuantity: number; // to warn if cart exceeds stock
}

// Subscriptions helper to share cart state across components (e.g. Navigation Header & Product Detail page)
let listeners: Array<(cart: CartItem[]) => void> = [];
let memoryCart: CartItem[] = [];

// Helper: load initial cart from localStorage safely in browser
function loadCartFromStorage(): CartItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const data = localStorage.getItem('platform_cart');
    return data ? JSON.parse(data) : [];
  } catch (e) {
    return [];
  }
}

function saveCartToStorage(cart: CartItem[]) {
  memoryCart = cart;
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem('platform_cart', JSON.stringify(cart));
    } catch (e) {
      // Ignore write errors
    }
  }
  listeners.forEach((listener) => listener([...memoryCart]));
}

export function useCart() {
  const [cart, setCart] = useState<CartItem[]>([]);

  useEffect(() => {
    // Sync initial state
    if (memoryCart.length === 0) {
      memoryCart = loadCartFromStorage();
    }
    setCart(memoryCart);

    const listener = (newCart: CartItem[]) => {
      setCart(newCart);
    };
    listeners.push(listener);
    return () => {
      listeners = listeners.filter((l) => l !== listener);
    };
  }, []);

  const addToCart = (product: any, enteredQuantity: number, enteredUnit: string) => {
    const factor = getConversionFactor(product.baseUnit, enteredUnit);
    const convertedQty = convertToInternalQuantity(enteredQuantity, factor);
    const amount = calculateTotalPrice(convertedQty, product.pricePerBaseUnit);

    const newItem: CartItem = {
      productId: product.id,
      sku: product.sku,
      name: product.name,
      baseUnit: product.baseUnit,
      pricePerBaseUnit: Number(product.pricePerBaseUnit),
      enteredQuantity,
      enteredUnit,
      conversionFactor: factor.toNumber(),
      convertedQuantity: convertedQty.toNumber(),
      calculatedAmount: amount.toNumber(),
      stockQuantity: Number(product.stockQuantity),
    };

    const existingIndex = memoryCart.findIndex((item) => item.productId === product.id);
    let updatedCart = [...memoryCart];

    if (existingIndex > -1) {
      // Overwrite or add? We will overwrite with the newly selected configuration for simplicity and direct checkout control
      updatedCart[existingIndex] = newItem;
    } else {
      updatedCart.push(newItem);
    }

    saveCartToStorage(updatedCart);
  };

  const removeFromCart = (productId: string) => {
    const updatedCart = memoryCart.filter((item) => item.productId !== productId);
    saveCartToStorage(updatedCart);
  };

  const updateQuantity = (productId: string, enteredQuantity: number, enteredUnit: string) => {
    const existingIndex = memoryCart.findIndex((item) => item.productId === productId);
    if (existingIndex === -1) return;

    const item = memoryCart[existingIndex];
    const factor = getConversionFactor(item.baseUnit, enteredUnit);
    const convertedQty = convertToInternalQuantity(enteredQuantity, factor);
    const amount = calculateTotalPrice(convertedQty, item.pricePerBaseUnit);

    const updatedCart = [...memoryCart];
    updatedCart[existingIndex] = {
      ...item,
      enteredQuantity,
      enteredUnit,
      conversionFactor: factor.toNumber(),
      convertedQuantity: convertedQty.toNumber(),
      calculatedAmount: amount.toNumber(),
    };

    saveCartToStorage(updatedCart);
  };

  const clearCart = () => {
    saveCartToStorage([]);
  };

  const totalAmount = cart.reduce((sum, item) => {
    return new Decimal(sum).add(item.calculatedAmount).toNumber();
  }, 0);

  return {
    cart,
    totalAmount,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
  };
}
