import { PrismaClient } from '@prisma/client';
import fs from 'fs';
import path from 'path';
import { Decimal } from 'decimal.js';

// Instantiate the Prisma Client singleton safely
let prisma: PrismaClient | null = null;
let isDbConnected = false;

// Check if running on the server
const isServer = typeof window === 'undefined';

if (isServer) {
  try {
    const hasUrl = !!process.env.DATABASE_URL;
    const isForcedDemo = process.env.NEXT_PUBLIC_DEMO_MODE === 'true';
    
    if (hasUrl && !isForcedDemo) {
      prisma = new PrismaClient({
        log: ['error'],
      });
      isDbConnected = true;
    }
  } catch (e) {
    console.warn('Database initialization failed. Falling back to Mock Demo Mode.');
    isDbConnected = false;
  }
}

// -------------------------------------------------------------
// LOCAL MOCK DATABASE READ/WRITE UTILITIES (JSON FILE STORAGE)
// -------------------------------------------------------------
const mockFilePath = path.join(process.cwd(), 'prisma', 'db-mock.json');

function readMockDb(): any {
  try {
    if (!fs.existsSync(mockFilePath)) {
      return { users: [], categories: [], products: [], inventoryLogs: [], quotations: [], orders: [] };
    }
    const data = fs.readFileSync(mockFilePath, 'utf8');
    return JSON.parse(data);
  } catch (e) {
    return { users: [], categories: [], products: [], inventoryLogs: [], quotations: [], orders: [] };
  }
}

function writeMockDb(data: any) {
  try {
    fs.writeFileSync(mockFilePath, JSON.stringify(data, null, 2), 'utf8');
  } catch (e) {
    console.error('Failed to write mock database:', e);
  }
}

// Connection error inspector
function isConnectionError(e: any): boolean {
  return (
    e.code?.startsWith('P10') ||
    e.code === 'P2021' || // Table does not exist
    e.message?.includes("Can't reach database server") ||
    e.message?.includes("database server is running") ||
    e.message?.includes("failed to connect") ||
    e.message?.includes("connection pool") ||
    e.message?.includes("Connection refused") ||
    e.message?.includes("timed out")
  );
}

// -------------------------------------------------------------
// DATA ACCESS SERVICE LAYER DEFINITION
// -------------------------------------------------------------
export const dbService = {
  isMockMode(): boolean {
    return !isDbConnected;
  },

  // USERS
  async getUserByEmail(email: string) {
    if (isDbConnected && prisma) {
      try {
        return await prisma.user.findUnique({ where: { email } });
      } catch (e: any) {
        if (isConnectionError(e)) {
          isDbConnected = false;
          console.warn('Prisma database connection failed. Falling back to Mock Mode.', e.message || e);
        } else {
          throw e;
        }
      }
    }
    const db = readMockDb();
    const user = db.users.find((u: any) => u.email.toLowerCase() === email.toLowerCase());
    return user || null;
  },

  async getUserById(id: string) {
    if (isDbConnected && prisma) {
      try {
        return await prisma.user.findUnique({ where: { id } });
      } catch (e: any) {
        if (isConnectionError(e)) {
          isDbConnected = false;
          console.warn('Prisma database connection failed. Falling back to Mock Mode.', e.message || e);
        } else {
          throw e;
        }
      }
    }
    const db = readMockDb();
    const user = db.users.find((u: any) => u.id === id);
    return user || null;
  },

  async createUser(data: { name: string; email: string; passwordHash: string; role: 'ADMIN' | 'SELLER' }) {
    if (isDbConnected && prisma) {
      try {
        return await prisma.user.create({ data });
      } catch (e: any) {
        if (isConnectionError(e)) {
          isDbConnected = false;
          console.warn('Prisma database connection failed. Falling back to Mock Mode.', e.message || e);
        } else {
          throw e;
        }
      }
    }
    const db = readMockDb();
    const newUser = {
      id: Math.random().toString(36).substring(2, 9),
      ...data,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    db.users.push(newUser);
    writeMockDb(db);
    return newUser;
  },

  // CATEGORIES
  async getCategories() {
    if (isDbConnected && prisma) {
      try {
        return await prisma.category.findMany({
          orderBy: { name: 'asc' },
        });
      } catch (e: any) {
        if (isConnectionError(e)) {
          isDbConnected = false;
          console.warn('Prisma database connection failed. Falling back to Mock Mode.', e.message || e);
        } else {
          throw e;
        }
      }
    }
    const db = readMockDb();
    return db.categories.sort((a: any, b: any) => a.name.localeCompare(b.name));
  },

  async createCategory(name: string) {
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
    if (isDbConnected && prisma) {
      try {
        return await prisma.category.create({
          data: { name, slug },
        });
      } catch (e: any) {
        if (isConnectionError(e)) {
          isDbConnected = false;
          console.warn('Prisma database connection failed. Falling back to Mock Mode.', e.message || e);
        } else {
          throw e;
        }
      }
    }
    const db = readMockDb();
    const newCat = {
      id: 'cat-' + Math.random().toString(36).substring(2, 5),
      name,
      slug,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    db.categories.push(newCat);
    writeMockDb(db);
    return newCat;
  },

  // PRODUCTS
  async getProducts() {
    if (isDbConnected && prisma) {
      try {
        const products = await prisma.product.findMany({
          include: { category: true },
          orderBy: { name: 'asc' },
        });
        return products.map(p => ({
          ...p,
          pricePerBaseUnit: Number(p.pricePerBaseUnit),
          stockQuantity: Number(p.stockQuantity),
          lowStockLimit: Number(p.lowStockLimit),
        }));
      } catch (e: any) {
        if (isConnectionError(e)) {
          isDbConnected = false;
          console.warn('Prisma database connection failed. Falling back to Mock Mode.', e.message || e);
        } else {
          throw e;
        }
      }
    }
    const db = readMockDb();
    return db.products.map((p: any) => ({
      ...p,
      category: db.categories.find((c: any) => c.id === p.categoryId),
    })).sort((a: any, b: any) => a.name.localeCompare(b.name));
  },

  async getProductById(id: string) {
    if (isDbConnected && prisma) {
      try {
        const p = await prisma.product.findUnique({
          where: { id },
          include: { category: true },
        });
        if (!p) return null;
        return {
          ...p,
          pricePerBaseUnit: Number(p.pricePerBaseUnit),
          stockQuantity: Number(p.stockQuantity),
          lowStockLimit: Number(p.lowStockLimit),
        };
      } catch (e: any) {
        if (isConnectionError(e)) {
          isDbConnected = false;
          console.warn('Prisma database connection failed. Falling back to Mock Mode.', e.message || e);
        } else {
          throw e;
        }
      }
    }
    const db = readMockDb();
    const p = db.products.find((prod: any) => prod.id === id);
    if (!p) return null;
    return {
      ...p,
      category: db.categories.find((c: any) => c.id === p.categoryId),
    };
  },

  async createProduct(data: {
    name: string;
    sku: string;
    description?: string;
    categoryId: string;
    baseUnit: 'G' | 'ML' | 'UNIT';
    pricePerBaseUnit: number;
    stockQuantity: number;
    lowStockLimit: number;
    userId: string;
  }) {
    const { userId, ...productData } = data;
    if (isDbConnected && prisma) {
      try {
        const product = await prisma.product.create({
          data: productData,
        });
        await prisma.inventoryLog.create({
          data: {
            productId: product.id,
            userId,
            changeQuantity: product.stockQuantity,
            type: 'STOCK_IN',
            notes: 'Initial inventory entry upon product creation',
          },
        });
        return product;
      } catch (e: any) {
        if (isConnectionError(e)) {
          isDbConnected = false;
          console.warn('Prisma database connection failed. Falling back to Mock Mode.', e.message || e);
        } else {
          throw e;
        }
      }
    }
    const db = readMockDb();
    const newProduct = {
      id: 'prod-' + Math.random().toString(36).substring(2, 9),
      ...productData,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const newLog = {
      id: 'log-' + Math.random().toString(36).substring(2, 9),
      productId: newProduct.id,
      userId,
      changeQuantity: newProduct.stockQuantity,
      type: 'STOCK_IN',
      notes: 'Initial inventory entry upon product creation',
      createdAt: new Date().toISOString(),
    };
    db.products.push(newProduct);
    db.inventoryLogs.push(newLog);
    writeMockDb(db);
    return newProduct;
  },

  async updateProduct(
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
    if (isDbConnected && prisma) {
      try {
        return await prisma.product.update({
          where: { id },
          data,
        });
      } catch (e: any) {
        if (isConnectionError(e)) {
          isDbConnected = false;
          console.warn('Prisma database connection failed. Falling back to Mock Mode.', e.message || e);
        } else {
          throw e;
        }
      }
    }
    const db = readMockDb();
    const idx = db.products.findIndex((p: any) => p.id === id);
    if (idx === -1) throw new Error('Product not found');
    
    const updated = {
      ...db.products[idx],
      ...data,
      updatedAt: new Date().toISOString(),
    };
    db.products[idx] = updated;
    writeMockDb(db);
    return updated;
  },

  async adjustStock(
    id: string,
    changeQuantity: number,
    type: 'STOCK_IN' | 'STOCK_OUT' | 'ADJUSTMENT' | 'SALE',
    notes: string,
    userId: string
  ) {
    if (isDbConnected && prisma) {
      try {
        const product = await prisma.product.findUnique({ where: { id } });
        if (!product) throw new Error('Product not found');

        const currentStock = new Decimal(product.stockQuantity);
        const newStock = currentStock.add(changeQuantity);

        const [updatedProduct] = await prisma.$transaction([
          prisma.product.update({
            where: { id },
            data: { stockQuantity: newStock },
          }),
          prisma.inventoryLog.create({
            data: {
              productId: id,
              userId,
              changeQuantity,
              type,
              notes,
            },
          }),
        ]);
        return updatedProduct;
      } catch (e: any) {
        if (isConnectionError(e)) {
          isDbConnected = false;
          console.warn('Prisma database connection failed. Falling back to Mock Mode.', e.message || e);
        } else {
          throw e;
        }
      }
    }
    const db = readMockDb();
    const idx = db.products.findIndex((p: any) => p.id === id);
    if (idx === -1) throw new Error('Product not found');

    const currentStock = db.products[idx].stockQuantity;
    const newStock = Number(new Decimal(currentStock).add(changeQuantity).toFixed(6));

    db.products[idx].stockQuantity = newStock;
    db.products[idx].updatedAt = new Date().toISOString();

    const newLog = {
      id: 'log-' + Math.random().toString(36).substring(2, 9),
      productId: id,
      userId,
      changeQuantity,
      type,
      notes,
      createdAt: new Date().toISOString(),
    };

    db.inventoryLogs.push(newLog);
    writeMockDb(db);
    return db.products[idx];
  },

  async deleteProduct(id: string) {
    if (isDbConnected && prisma) {
      try {
        return await prisma.product.delete({ where: { id } });
      } catch (e: any) {
        if (isConnectionError(e)) {
          isDbConnected = false;
          console.warn('Prisma database connection failed. Falling back to Mock Mode.', e.message || e);
        } else {
          throw e;
        }
      }
    }
    const db = readMockDb();
    db.products = db.products.filter((p: any) => p.id !== id);
    db.inventoryLogs = db.inventoryLogs.filter((l: any) => l.productId !== id);
    writeMockDb(db);
    return true;
  },

  // INVENTORY LOGS
  async getInventoryLogs() {
    if (isDbConnected && prisma) {
      try {
        const logs = await prisma.inventoryLog.findMany({
          include: { product: true, user: true },
          orderBy: { createdAt: 'desc' },
          take: 100,
        });
        return logs.map(l => ({
          ...l,
          changeQuantity: Number(l.changeQuantity),
          product: {
            ...l.product,
            pricePerBaseUnit: Number(l.product.pricePerBaseUnit),
            stockQuantity: Number(l.product.stockQuantity),
          }
        }));
      } catch (e: any) {
        if (isConnectionError(e)) {
          isDbConnected = false;
          console.warn('Prisma database connection failed. Falling back to Mock Mode.', e.message || e);
        } else {
          throw e;
        }
      }
    }
    const db = readMockDb();
    return db.inventoryLogs
      .map((l: any) => ({
        ...l,
        product: db.products.find((p: any) => p.id === l.productId),
        user: db.users.find((u: any) => u.id === l.userId),
      }))
      .sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  // QUOTATIONS
  async getQuotations() {
    if (isDbConnected && prisma) {
      try {
        const quotations = await prisma.quotation.findMany({
          include: { user: true, items: { include: { product: true } } },
          orderBy: { createdAt: 'desc' },
        });
        return quotations.map(q => ({
          ...q,
          totalAmount: Number(q.totalAmount),
          items: q.items.map(i => ({
            ...i,
            enteredQuantity: Number(i.enteredQuantity),
            conversionFactor: Number(i.conversionFactor),
            convertedQuantity: Number(i.convertedQuantity),
            pricePerBaseUnit: Number(i.pricePerBaseUnit),
            calculatedAmount: Number(i.calculatedAmount),
          })),
        }));
      } catch (e: any) {
        if (isConnectionError(e)) {
          isDbConnected = false;
          console.warn('Prisma database connection failed. Falling back to Mock Mode.', e.message || e);
        } else {
          throw e;
        }
      }
    }
    const db = readMockDb();
    return db.quotations
      .map((q: any) => ({
        ...q,
        user: db.users.find((u: any) => u.id === q.userId),
        items: db.quotationItems
          .filter((qi: any) => qi.quotationId === q.id)
          .map((qi: any) => ({
            ...qi,
            product: db.products.find((p: any) => p.id === qi.productId),
          })),
      }))
      .sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  async createQuotation(
    userId: string,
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
    const totalAmount = items.reduce(
      (sum, item) => new Decimal(sum).add(item.calculatedAmount).toNumber(),
      0
    );

    if (isDbConnected && prisma) {
      try {
        return await prisma.quotation.create({
          data: {
            userId,
            clientName,
            clientEmail,
            totalAmount,
            items: {
              create: items.map((i) => ({
                productId: i.productId,
                enteredQuantity: i.enteredQuantity,
                enteredUnit: i.enteredUnit,
                conversionFactor: i.conversionFactor,
                convertedQuantity: i.convertedQuantity,
                pricePerBaseUnit: i.pricePerBaseUnit,
                calculatedAmount: i.calculatedAmount,
              })),
            },
          },
          include: { items: true },
        });
      } catch (e: any) {
        if (isConnectionError(e)) {
          isDbConnected = false;
          console.warn('Prisma database connection failed. Falling back to Mock Mode.', e.message || e);
        } else {
          throw e;
        }
      }
    }
    const db = readMockDb();
    const qId = 'quot-' + Math.random().toString(36).substring(2, 9);
    const newQuotation = {
      id: qId,
      userId,
      clientName,
      clientEmail,
      status: 'DRAFT' as any,
      totalAmount,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const newItems = items.map((i) => ({
      id: 'qitem-' + Math.random().toString(36).substring(2, 9),
      quotationId: qId,
      ...i,
    }));

    db.quotations.push(newQuotation);
    db.quotationItems.push(...newItems);
    writeMockDb(db);
    
    return {
      ...newQuotation,
      items: newItems,
    };
  },

  async updateQuotationStatus(id: string, status: 'DRAFT' | 'SENT' | 'ACCEPTED' | 'REJECTED' | 'EXPIRED' | 'CONVERTED_TO_ORDER') {
    if (isDbConnected && prisma) {
      try {
        return await prisma.quotation.update({
          where: { id },
          data: { status },
        });
      } catch (e: any) {
        if (isConnectionError(e)) {
          isDbConnected = false;
          console.warn('Prisma database connection failed. Falling back to Mock Mode.', e.message || e);
        } else {
          throw e;
        }
      }
    }
    const db = readMockDb();
    const idx = db.quotations.findIndex((q: any) => q.id === id);
    if (idx === -1) throw new Error('Quotation not found');
    db.quotations[idx].status = status;
    db.quotations[idx].updatedAt = new Date().toISOString();
    writeMockDb(db);
    return db.quotations[idx];
  },

  // ORDERS
  async getOrders() {
    if (isDbConnected && prisma) {
      try {
        const orders = await prisma.order.findMany({
          include: { user: true, items: { include: { product: true } } },
          orderBy: { createdAt: 'desc' },
        });
        return orders.map(o => ({
          ...o,
          totalAmount: Number(o.totalAmount),
          items: o.items.map(i => ({
            ...i,
            enteredQuantity: Number(i.enteredQuantity),
            conversionFactor: Number(i.conversionFactor),
            convertedQuantity: Number(i.convertedQuantity),
            pricePerBaseUnit: Number(i.pricePerBaseUnit),
            calculatedAmount: Number(i.calculatedAmount),
          })),
        }));
      } catch (e: any) {
        if (isConnectionError(e)) {
          isDbConnected = false;
          console.warn('Prisma database connection failed. Falling back to Mock Mode.', e.message || e);
        } else {
          throw e;
        }
      }
    }
    const db = readMockDb();
    return db.orders
      .map((o: any) => ({
        ...o,
        user: db.users.find((u: any) => u.id === o.userId),
        items: db.orderItems
          .filter((oi: any) => oi.orderId === o.id)
          .map((oi: any) => ({
            ...oi,
            product: db.products.find((p: any) => p.id === oi.productId),
          })),
      }))
      .sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  async createOrder(
    userId: string,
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
    const totalAmount = items.reduce(
      (sum, item) => new Decimal(sum).add(item.calculatedAmount).toNumber(),
      0
    );

    if (isDbConnected && prisma) {
      try {
        return await prisma.$transaction(async (tx) => {
          const order = await tx.order.create({
            data: {
              userId,
              clientName,
              clientEmail,
              totalAmount,
              quotationId,
              items: {
                create: items.map((i) => ({
                  productId: i.productId,
                  enteredQuantity: i.enteredQuantity,
                  enteredUnit: i.enteredUnit,
                  conversionFactor: i.conversionFactor,
                  convertedQuantity: i.convertedQuantity,
                  pricePerBaseUnit: i.pricePerBaseUnit,
                  calculatedAmount: i.calculatedAmount,
                })),
              },
            },
          });

          for (const item of items) {
            const product = await tx.product.findUnique({
              where: { id: item.productId },
            });
            if (!product) throw new Error(`Product not found: ${item.productId}`);
            
            const newStock = new Decimal(product.stockQuantity).sub(item.convertedQuantity);
            
            await tx.product.update({
              where: { id: item.productId },
              data: { stockQuantity: newStock },
            });

            await tx.inventoryLog.create({
              data: {
                productId: item.productId,
                userId,
                changeQuantity: -item.convertedQuantity,
                type: 'SALE',
                notes: `Stock reduction from order #${order.id.slice(0, 8)}`,
              },
            });
          }

          if (quotationId) {
            await tx.quotation.update({
              where: { id: quotationId },
              data: { status: 'CONVERTED_TO_ORDER' },
            });
          }

          return order;
        });
      } catch (e: any) {
        if (isConnectionError(e)) {
          isDbConnected = false;
          console.warn('Prisma database connection failed. Falling back to Mock Mode.', e.message || e);
        } else {
          throw e;
        }
      }
    }
    const db = readMockDb();
    const oId = 'ord-' + Math.random().toString(36).substring(2, 9);
    const newOrder = {
      id: oId,
      userId,
      clientName,
      clientEmail,
      status: 'PENDING' as any,
      totalAmount,
      quotationId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const newItems = items.map((i) => ({
      id: 'oitem-' + Math.random().toString(36).substring(2, 9),
      orderId: oId,
      ...i,
    }));

    for (const item of items) {
      const prodIdx = db.products.findIndex((p: any) => p.id === item.productId);
      if (prodIdx !== -1) {
        const currentStock = db.products[prodIdx].stockQuantity;
        db.products[prodIdx].stockQuantity = Number(
          new Decimal(currentStock).sub(item.convertedQuantity).toFixed(6)
        );
        db.products[prodIdx].updatedAt = new Date().toISOString();

        db.inventoryLogs.push({
          id: 'log-' + Math.random().toString(36).substring(2, 9),
          productId: item.productId,
          userId,
          changeQuantity: -item.convertedQuantity,
          type: 'SALE',
          notes: `Stock reduction from order #${oId.slice(0, 8)}`,
          createdAt: new Date().toISOString(),
        });
      }
    }

    db.orders.push(newOrder);
    db.orderItems.push(...newItems);

    if (quotationId) {
      const qIdx = db.quotations.findIndex((q: any) => q.id === quotationId);
      if (qIdx !== -1) {
        db.quotations[qIdx].status = 'CONVERTED_TO_ORDER';
        db.quotations[qIdx].updatedAt = new Date().toISOString();
      }
    }

    writeMockDb(db);
    return newOrder;
  },

  async updateOrderStatus(id: string, status: 'PENDING' | 'PROCESSING' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED') {
    if (isDbConnected && prisma) {
      try {
        return await prisma.order.update({
          where: { id },
          data: { status },
        });
      } catch (e: any) {
        if (isConnectionError(e)) {
          isDbConnected = false;
          console.warn('Prisma database connection failed. Falling back to Mock Mode.', e.message || e);
        } else {
          throw e;
        }
      }
    }
    const db = readMockDb();
    const idx = db.orders.findIndex((o: any) => o.id === id);
    if (idx === -1) throw new Error('Order not found');
    
    const oldStatus = db.orders[idx].status;
    db.orders[idx].status = status;
    db.orders[idx].updatedAt = new Date().toISOString();

    if (status === 'CANCELLED' && oldStatus !== 'CANCELLED') {
      const oItems = db.orderItems.filter((oi: any) => oi.orderId === id);
      for (const item of oItems) {
        const prodIdx = db.products.findIndex((p: any) => p.id === item.productId);
        if (prodIdx !== -1) {
          const currentStock = db.products[prodIdx].stockQuantity;
          db.products[prodIdx].stockQuantity = Number(
            new Decimal(currentStock).add(item.convertedQuantity).toFixed(6)
          );
          db.inventoryLogs.push({
            id: 'log-' + Math.random().toString(36).substring(2, 9),
            productId: item.productId,
            userId: db.orders[idx].userId,
            changeQuantity: item.convertedQuantity,
            type: 'STOCK_IN',
            notes: `Stock restored from cancelled order #${id.slice(0, 8)}`,
            createdAt: new Date().toISOString(),
          });
        }
      }
    }

    writeMockDb(db);
    return db.orders[idx];
  },

  // ANALYTICS & STATS
  async getDashboardStats() {
    const products = await this.getProducts();
    const orders = await this.getOrders();
    const quotations = await this.getQuotations();

    const totalProducts = products.length;

    let totalGrams = new Decimal(0);
    let totalMilliliters = new Decimal(0);
    let totalCountUnits = new Decimal(0);
    let lowStockCount = 0;

    products.forEach((p: any) => {
      const stock = new Decimal(p.stockQuantity);
      if (p.baseUnit === 'G') totalGrams = totalGrams.add(stock);
      if (p.baseUnit === 'ML') totalMilliliters = totalMilliliters.add(stock);
      if (p.baseUnit === 'UNIT') totalCountUnits = totalCountUnits.add(stock);

      if (stock.lte(p.lowStockLimit)) {
        lowStockCount++;
      }
    });

    const revenueOrders = orders.filter((o: any) => o.status !== 'CANCELLED');
    const totalRevenue = revenueOrders.reduce(
      (sum: number, o: any) => new Decimal(sum).add(o.totalAmount).toNumber(),
      0
    );

    const quotationCount = quotations.length;
    const acceptedQuotations = quotations.filter((q: any) => q.status === 'ACCEPTED' || q.status === 'CONVERTED_TO_ORDER').length;
    const acceptRate = quotationCount > 0 ? Math.round((acceptedQuotations / quotationCount) * 100) : 0;

    return {
      totalProducts,
      inventorySummary: {
        weight: totalGrams.toNumber(),
        volume: totalMilliliters.toNumber(),
        count: totalCountUnits.toNumber(),
      },
      lowStockCount,
      totalRevenue,
      totalOrders: orders.length,
      quotations: {
        total: quotationCount,
        acceptRate,
      },
      recentOrders: orders.slice(0, 5),
    };
  },

  async getQuotationsByEmail(email: string) {
    const quotes = await this.getQuotations();
    return quotes.filter((q: any) => q.clientEmail.toLowerCase() === email.toLowerCase());
  },

  async getOrdersByEmail(email: string) {
    const orders = await this.getOrders();
    return orders.filter((o: any) => o.clientEmail.toLowerCase() === email.toLowerCase());
  }
};
