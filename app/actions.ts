'use server';

import { revalidatePath } from 'next/cache';
import { dbService } from '@/lib/db-service';
import { verifyPassword, setSessionCookie, removeSessionCookie, getSession } from '@/lib/auth';

/**
 * AUTH ACTIONS
 */
export async function loginAction(prevState: any, formData: FormData) {
  try {
    const email = formData.get('email') as string;
    const password = formData.get('password') as string;

    if (!email || !password) {
      return { success: false, error: 'Email and password are required.' };
    }

    const user = await dbService.getUserByEmail(email);
    if (!user) {
      return { success: false, error: 'Invalid email or password.' };
    }

    const isPasswordCorrect = await verifyPassword(password, user.passwordHash);
    if (!isPasswordCorrect) {
      return { success: false, error: 'Invalid email or password.' };
    }

    // Set cookie
    await setSessionCookie({
      id: user.id,
      email: user.email,
      role: user.role as 'ADMIN' | 'SELLER',
      name: user.name,
    });

    return {
      success: true,
      role: user.role,
    };
  } catch (e: any) {
    return { success: false, error: e.message || 'An unexpected error occurred.' };
  }
}

export async function logoutAction() {
  await removeSessionCookie();
  return { success: true };
}

/**
 * PRODUCT ACTIONS
 */
export async function createProductAction(data: {
  name: string;
  sku: string;
  description?: string;
  categoryId: string;
  baseUnit: 'G' | 'ML' | 'UNIT';
  pricePerBaseUnit: number;
  stockQuantity: number;
  lowStockLimit: number;
}) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'ADMIN') {
      return { success: false, error: 'Unauthorized.' };
    }

    await dbService.createProduct({
      ...data,
      userId: session.id,
    });

    revalidatePath('/admin/products');
    revalidatePath('/admin');
    revalidatePath('/seller');
    return { success: true };
  } catch (e: any) {
    return { success: false, error: e.message || 'Failed to create product.' };
  }
}

export async function updateProductAction(
  id: string,
  data: {
    name?: string;
    sku?: string;
    description?: string;
    categoryId?: string;
    baseUnit?: 'G' | 'ML' | 'UNIT';
    pricePerBaseUnit?: number;
    lowStockLimit?: number;
  }
) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'ADMIN') {
      return { success: false, error: 'Unauthorized.' };
    }

    await dbService.updateProduct(id, data);

    revalidatePath('/admin/products');
    revalidatePath('/seller');
    return { success: true };
  } catch (e: any) {
    return { success: false, error: e.message || 'Failed to update product.' };
  }
}

export async function adjustStockAction(
  productId: string,
  changeQuantity: number,
  type: 'STOCK_IN' | 'STOCK_OUT' | 'ADJUSTMENT',
  notes: string
) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'ADMIN') {
      return { success: false, error: 'Unauthorized.' };
    }

    await dbService.adjustStock(productId, changeQuantity, type, notes, session.id);

    revalidatePath('/admin/inventory');
    revalidatePath('/admin/products');
    revalidatePath('/admin');
    revalidatePath('/seller');
    return { success: true };
  } catch (e: any) {
    return { success: false, error: e.message || 'Failed to adjust stock.' };
  }
}

export async function deleteProductAction(id: string) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'ADMIN') {
      return { success: false, error: 'Unauthorized.' };
    }

    await dbService.deleteProduct(id);

    revalidatePath('/admin/products');
    revalidatePath('/admin');
    revalidatePath('/seller');
    return { success: true };
  } catch (e: any) {
    return { success: false, error: e.message || 'Failed to delete product.' };
  }
}

export async function createCategoryAction(name: string) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'ADMIN') {
      return { success: false, error: 'Unauthorized.' };
    }

    if (!name || !name.trim()) {
      return { success: false, error: 'Category name is required.' };
    }

    await dbService.createCategory(name.trim());

    revalidatePath('/admin/products');
    return { success: true };
  } catch (e: any) {
    return { success: false, error: e.message || 'Failed to create category.' };
  }
}

/**
 * QUOTATION ACTIONS
 */
export async function createQuotationAction(
  clientName: string,
  clientEmail: string,
  items: Array<{
    productId: string;
    enteredQuantity: number;
    enteredUnit: string;
    conversionFactor: number;
    convertedQuantity: number;
    pricePerBaseUnit: number;
    calculatedAmount: number;
  }>
) {
  try {
    const session = await getSession();
    if (!session) {
      return { success: false, error: 'Unauthorized.' };
    }

    const quotation = await dbService.createQuotation(
      session.id,
      clientName,
      clientEmail,
      items
    );

    revalidatePath('/seller/quotations');
    revalidatePath('/admin/transactions');
    revalidatePath('/admin');
    return { success: true, quotationId: quotation.id };
  } catch (e: any) {
    return { success: false, error: e.message || 'Failed to create quotation.' };
  }
}

export async function updateQuotationStatusAction(
  id: string,
  status: 'DRAFT' | 'SENT' | 'ACCEPTED' | 'REJECTED' | 'EXPIRED' | 'CONVERTED_TO_ORDER'
) {
  try {
    const session = await getSession();
    if (!session) {
      return { success: false, error: 'Unauthorized.' };
    }

    await dbService.updateQuotationStatus(id, status);

    revalidatePath('/seller/quotations');
    revalidatePath('/admin/transactions');
    revalidatePath('/admin');
    return { success: true };
  } catch (e: any) {
    return { success: false, error: e.message || 'Failed to update quotation.' };
  }
}

/**
 * ORDER ACTIONS
 */
export async function createOrderAction(
  clientName: string,
  clientEmail: string,
  items: Array<{
    productId: string;
    enteredQuantity: number;
    enteredUnit: string;
    conversionFactor: number;
    convertedQuantity: number;
    pricePerBaseUnit: number;
    calculatedAmount: number;
  }>,
  quotationId?: string
) {
  try {
    const session = await getSession();
    if (!session) {
      return { success: false, error: 'Unauthorized.' };
    }

    // Verify stock is sufficient before proceeding
    for (const item of items) {
      const prod = await dbService.getProductById(item.productId);
      if (!prod) {
        return { success: false, error: `Product not found.` };
      }
      if (Number(prod.stockQuantity) < item.convertedQuantity) {
        return {
          success: false,
          error: `Insufficient stock for product "${prod.name}". Available: ${prod.stockQuantity} ${prod.baseUnit}, Requested: ${item.convertedQuantity} ${prod.baseUnit}.`,
        };
      }
    }

    const order = await dbService.createOrder(
      session.id,
      clientName,
      clientEmail,
      items,
      quotationId
    );

    revalidatePath('/seller/orders');
    revalidatePath('/seller/quotations');
    revalidatePath('/admin/transactions');
    revalidatePath('/admin/inventory');
    revalidatePath('/admin');
    revalidatePath('/seller');
    return { success: true, orderId: order.id };
  } catch (e: any) {
    return { success: false, error: e.message || 'Failed to place order.' };
  }
}

export async function updateOrderStatusAction(
  id: string,
  status: 'PENDING' | 'PROCESSING' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED'
) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'ADMIN') {
      return { success: false, error: 'Unauthorized.' };
    }

    await dbService.updateOrderStatus(id, status);

    revalidatePath('/admin/transactions');
    revalidatePath('/admin/inventory');
    revalidatePath('/admin');
    revalidatePath('/seller/orders');
    return { success: true };
  } catch (e: any) {
    return { success: false, error: e.message || 'Failed to update order.' };
  }
}

export async function bulkRestockAction(
  items: Array<{ productId: string; changeQuantity: number; notes: string }>
) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'ADMIN') {
      return { success: false, error: 'Unauthorized.' };
    }

    for (const item of items) {
      await dbService.adjustStock(
        item.productId,
        item.changeQuantity,
        'STOCK_IN',
        item.notes,
        session.id
      );
    }

    revalidatePath('/admin');
    revalidatePath('/admin/inventory');
    revalidatePath('/admin/products');
    revalidatePath('/seller');
    return { success: true };
  } catch (e: any) {
    return { success: false, error: e.message || 'Failed to perform bulk restock.' };
  }
}
