import { Decimal } from 'decimal.js';

// Setup Decimal configuration for high-precision accounting
Decimal.set({ precision: 20, rounding: Decimal.ROUND_HALF_UP });

export type BaseUnit = 'G' | 'ML' | 'UNIT';

// Standard conversion factors to get to internal storage units:
// - Weight: grams (G)
// - Volume: milliliters (ML)
// - Count: units (UNIT)
export const CONVERSION_FACTORS: Record<BaseUnit, Record<string, number>> = {
  G: {
    g: 1.0,
    kg: 1000.0,
    lb: 453.59237,
    oz: 28.349523,
  },
  ML: {
    ml: 1.0,
    mL: 1.0,
    L: 1000.0,
    gal: 3785.411784,
    floz: 29.57353,
  },
  UNIT: {
    unit: 1.0,
    pack: 12.0,
    box: 100.0,
  },
};

// Friendly names for display
export const UNIT_LABELS: Record<string, string> = {
  g: 'Grams (g)',
  kg: 'Kilograms (kg)',
  lb: 'Pounds (lb)',
  oz: 'Ounces (oz)',
  mL: 'Milliliters (mL)',
  ml: 'Milliliters (mL)',
  L: 'Liters (L)',
  gal: 'Gallons (gal)',
  floz: 'Fluid Ounces (fl oz)',
  unit: 'Individual Unit',
  pack: 'Pack (12x)',
  box: 'Box (100x)',
};

/**
 * Gets the conversion factor to translate entered unit to internal base unit
 */
export function getConversionFactor(baseUnit: BaseUnit, enteredUnit: string): Decimal {
  const factors = CONVERSION_FACTORS[baseUnit];
  if (!factors) {
    return new Decimal(1);
  }

  // Handle case-insensitivity to make matching robust
  const unitKey = Object.keys(factors).find(
    (k) => k.toLowerCase() === enteredUnit.toLowerCase()
  );

  if (!unitKey) {
    return new Decimal(1);
  }

  return new Decimal(factors[unitKey]);
}

/**
 * Converts quantity from user entered unit to stored internal unit
 */
export function convertToInternalQuantity(
  enteredQuantity: string | number | Decimal,
  factor: string | number | Decimal
): Decimal {
  try {
    const qty = new Decimal(enteredQuantity);
    const fact = new Decimal(factor);
    return qty.mul(fact);
  } catch (e) {
    return new Decimal(0);
  }
}

/**
 * Calculates price based on converted quantity and internal base unit price
 */
export function calculateTotalPrice(
  convertedQuantity: string | number | Decimal,
  pricePerBaseUnit: string | number | Decimal
): Decimal {
  try {
    const qty = new Decimal(convertedQuantity);
    const price = new Decimal(pricePerBaseUnit);
    return qty.mul(price);
  } catch (e) {
    return new Decimal(0);
  }
}

/**
 * Converts internal stock quantity to entered display unit
 * E.g., Stored 2000 g -> Kilograms display = 2 kg
 */
export function convertFromInternalQuantity(
  internalQuantity: string | number | Decimal,
  factor: string | number | Decimal
): Decimal {
  try {
    const qty = new Decimal(internalQuantity);
    const fact = new Decimal(factor);
    if (fact.isZero()) return new Decimal(0);
    return qty.div(fact);
  } catch (e) {
    return new Decimal(0);
  }
}

/**
 * Format helper for currency display
 */
export function formatCurrency(amount: string | number | Decimal): string {
  try {
    const val = new Decimal(amount);
    return `₹${val.toFixed(2)}`;
  } catch (e) {
    return '₹0.00';
  }
}

/**
 * Format helper for quantities to avoid excessive trailing zeros while keeping decimals
 */
export function formatQuantity(qty: string | number | Decimal, decimals = 4): string {
  try {
    const val = new Decimal(qty);
    // Remove trailing zeros
    const str = val.toFixed(decimals);
    return parseFloat(str).toString();
  } catch (e) {
    return '0';
  }
}
