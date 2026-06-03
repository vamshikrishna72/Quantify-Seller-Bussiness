const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('Starting database seeding...');

  // 1. Clean existing data
  console.log('Cleaning existing tables...');
  await prisma.orderItem.deleteMany({});
  await prisma.order.deleteMany({});
  await prisma.quotationItem.deleteMany({});
  await prisma.quotation.deleteMany({});
  await prisma.inventoryLog.deleteMany({});
  await prisma.product.deleteMany({});
  await prisma.category.deleteMany({});
  await prisma.user.deleteMany({});

  // 2. Seed Users
  console.log('Seeding users...');
  const salt = await bcrypt.genSalt(10);
  const adminPasswordHash = await bcrypt.hash('adminpassword', salt);
  const sellerPasswordHash = await bcrypt.hash('sellerpassword', salt);

  const admin = await prisma.user.create({
    data: {
      name: 'Admin Manager',
      email: 'admin@platform.com',
      passwordHash: adminPasswordHash,
      role: 'ADMIN',
    },
  });

  const seller = await prisma.user.create({
    data: {
      name: 'Sarah Seller',
      email: 'seller@platform.com',
      passwordHash: sellerPasswordHash,
      role: 'SELLER',
    },
  });

  const buyerPasswordHash = await bcrypt.hash('buyerpassword', salt);
  const buyer = await prisma.user.create({
    data: {
      name: 'Babu Buyer',
      email: 'buyer@platform.com',
      passwordHash: buyerPasswordHash,
      role: 'BUYER',
    },
  });

  console.log(`Created users: Admin (${admin.email}), Seller (${seller.email}), Buyer (${buyer.email})`);

  // 3. Seed Categories
  console.log('Seeding categories...');
  const grainsCategory = await prisma.category.create({
    data: { name: 'Grains & Pantry', slug: 'grains-pantry' },
  });

  const liquidsCategory = await prisma.category.create({
    data: { name: 'Liquids & Beverages', slug: 'liquids-beverages' },
  });

  const hardwareCategory = await prisma.category.create({
    data: { name: 'Hardware & Supplies', slug: 'hardware-supplies' },
  });

  // 4. Seed Products
  console.log('Seeding products...');
  
  // Basmati Rice: Weight (G), Price: ₹0.06 per gram (₹60 per kg), Stock: 500,000 g (500 kg), Low Limit: 50,000 g (50 kg)
  const rice = await prisma.product.create({
    data: {
      name: 'Premium Basmati Rice',
      sku: 'GRA-RICE-001',
      description: 'Extra-long grain premium aged aromatic rice.',
      categoryId: grainsCategory.id,
      baseUnit: 'G',
      pricePerBaseUnit: 0.06,
      stockQuantity: 500000.0,
      lowStockLimit: 50000.0,
    },
  });

  // Olive Oil: Volume (ML), Price: ₹0.80 per mL (₹800 per L), Stock: 5,000 mL (5 L) - low stock!, Low Limit: 10,000 mL (10 L)
  const oliveOil = await prisma.product.create({
    data: {
      name: 'Extra Virgin Olive Oil',
      sku: 'LIQ-OLIVE-001',
      description: 'First cold pressed organic olive oil imported from Italy.',
      categoryId: liquidsCategory.id,
      baseUnit: 'ML',
      pricePerBaseUnit: 0.80,
      stockQuantity: 5000.0,
      lowStockLimit: 10000.0,
    },
  });

  // Liquid Detergent: Volume (ML), Price: ₹0.15 per mL (₹150 per L), Stock: 150,000 mL (150 L), Low Limit: 30,000 mL (30 L)
  const detergent = await prisma.product.create({
    data: {
      name: 'EcoClean Liquid Detergent',
      sku: 'LIQ-DET-002',
      description: 'Concentrated biodegradable laundry detergent.',
      categoryId: liquidsCategory.id,
      baseUnit: 'ML',
      pricePerBaseUnit: 0.15,
      stockQuantity: 150000.0,
      lowStockLimit: 30000.0,
    },
  });

  // Stainless Steel Screws: Count (UNIT), Price: ₹5.00 each, Stock: 120 units - low stock!, Low Limit: 200 units
  const screws = await prisma.product.create({
    data: {
      name: 'Stainless Steel Screws (M4)',
      sku: 'HDW-SCREW-001',
      description: 'Corrosion resistant self-tapping screws, 20mm length.',
      categoryId: hardwareCategory.id,
      baseUnit: 'UNIT',
      pricePerBaseUnit: 5.00,
      stockQuantity: 120.0,
      lowStockLimit: 200.0,
    },
  });

  // Cardboard Packing Box: Count (UNIT), Price: ₹40.00 each, Stock: 800 units, Low Limit: 150 units
  const boxes = await prisma.product.create({
    data: {
      name: 'Medium Shipping Box',
      sku: 'HDW-BOX-002',
      description: 'Heavy duty double-walled cardboard shipping box 30x30x30cm.',
      categoryId: hardwareCategory.id,
      baseUnit: 'UNIT',
      pricePerBaseUnit: 40.00,
      stockQuantity: 800.0,
      lowStockLimit: 150.0,
    },
  });

  console.log('Seeding initial inventory logs...');
  // Seed initial stock logs for products
  const productsList = [rice, oliveOil, detergent, screws, boxes];
  for (const product of productsList) {
    await prisma.inventoryLog.create({
      data: {
        productId: product.id,
        userId: admin.id,
        changeQuantity: product.stockQuantity,
        type: 'STOCK_IN',
        notes: 'Initial stock intake from seed script',
      },
    });
  }

  console.log('Database seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error('Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
