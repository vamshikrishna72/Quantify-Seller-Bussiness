# Quantify SaaS — Premium Inventory, Quotation & Order Management Platform

Quantify SaaS is a modern, startup-grade, enterprise-ready **Inventory + Quotation + Order Management Platform** designed to solve complex multi-unit billing calculations. Inspired by premium design systems like Linear, Stripe, and Vercel, this application delivers a highly polished, recruiter-impressing user experience coupled with a robust, zero-float mathematical execution engine.

---

## 🚀 Core Architectural Highlights

1. **Next.js 14 App Router & React Server Components**: Highly optimized page loading with server-side data fetching (`dbService`) for minimal client latency.
2. **Hybrid Storage Layer (Prisma PostgreSQL + JSON Fallback)**: Runs out-of-the-box in **Mock Demo Mode** using a local file database (`prisma/db-mock.json`) if no Neon PostgreSQL database connection string is present. Simply insert `DATABASE_URL` in `.env` to swap to live Postgres instantly.
3. **Web Crypto Edge Middleware**: Route-based role authorization (`/admin` and `/seller`) executed securely on the edge using browser-native Web Crypto APIs, preventing edge runtime crashes.
4. **Precision Conversion & Pricing Engine**: Built using `decimal.js` to execute high-precision arithmetic, entirely avoiding IEEE 754 floating-point rounding errors.

---

## 📐 Database Schema & Relational Design

The database schema is modeled via Prisma for PostgreSQL with specific numeric scale mappings:

```mermaid
erDiagram
    users ||--o{ quotations : drafts
    users ||--o{ orders : places
    users ||--o{ inventory_logs : audits
    categories ||--|{ products : contains
    products ||--o{ quotation_items : quoted
    products ||--o{ order_items : ordered
    products ||--o{ inventory_logs : logs
    quotations ||--o{ quotation_items : contains
    orders ||--o{ order_items : contains
    quotations ||--|| orders : converts
```

### Key Models Description
- **User**: Stores hashed credentials with role enums (`ADMIN`, `SELLER`).
- **Category**: Product categories allowing segmented filtering.
- **Product**: Tracks items with an internal `baseUnit` (`G`, `ML`, `UNIT`), base pricing, and low-level threshold limit warnings.
- **InventoryLog**: Double-entry ledger recording stock fluctuations (positive changes for intakes, negative for sales or write-offs).
- **Quotation / QuotationItem**: Handles quote drafts before customer commitments.
- **Order / OrderItem**: Places final sales orders. Automatically decrements inventory stock levels.

*Note: All stock quantities, conversion multipliers, and pricing columns use PostgreSQL `NUMERIC` types, mapped to `@db.Decimal(18, 6)` in Prisma, ensuring 6 decimal places of precision.*

---

## ⚖️ Unit Conversion & Pricing Strategy

To keep database records clean and mathematically consistent, the platform translates all entries into **Internal Storage Base Units**:

*   **Weight** is internally stored in **Grams (g)**.
*   **Volume** is internally stored in **Milliliters (mL)**.
*   **Count** is internally stored in **Individual Units (pcs)**.

### Conversion Matrix

| Unit Type | Unit | Display Name | Internal Unit | Conversion Factor (Multiplier) |
| :--- | :--- | :--- | :--- | :--- |
| **Weight** | `g` | Grams | Grams (`G`) | `1.0` |
| | `kg` | Kilograms | Grams (`G`) | `1000.0` |
| | `lb` | Pounds | Grams (`G`) | `453.59237` |
| | `oz` | Ounces | Grams (`G`) | `28.349523` |
| **Volume** | `mL` | Milliliters | Milliliters (`ML`) | `1.0` |
| | `L` | Liters | Milliliters (`ML`) | `1000.0` |
| | `gal` | Gallons | Milliliters (`ML`) | `3785.411784` |
| | `floz` | Fluid Ounces | Milliliters (`ML`) | `29.57353` |
| **Count** | `unit`| Single Unit | Pieces (`UNIT`) | `1.0` |
| | `pack`| Pack of 12 | Pieces (`UNIT`) | `12.0` |
| | `box` | Box of 100 | Pieces (`UNIT`) | `100.0` |

### The Mathematical Formulas
- **Converted Internal Quantity**:
  $$ Q_{\text{internal}} = Q_{\text{entered}} \times \text{Factor} $$
- **Calculated Total Cost**:
  $$ C_{\text{total}} = Q_{\text{internal}} \times P_{\text{base}} $$
  *(where $P_{\text{base}}$ is the price per single Gram, Milliliter, or Unit)*

---

## ⚙️ Setup & Execution Instructions

### 1. Prerequisites
- Node.js v18.0.0+
- npm v9.0.0+

### 2. Installation
Clone the repository and run:
```bash
npm install --legacy-peer-deps
```

### 3. Database Migration & Seed (PostgreSQL)
Ensure your `.env` contains a valid `DATABASE_URL` connection string, then run:
```bash
npx prisma migrate dev --name init
npx prisma db seed
```
*If you don't have a PostgreSQL database ready, skip this step! The platform will automatically run in local Demo Mode using `prisma/db-mock.json`.*

### 4. Running the Dev Server
Launch the development server:
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) to inspect the application.

---

## 🔑 Test Credentials & Demo Shortcuts

For the convenience of recruiters, the Login Page includes a **One-Click Autofill preset selector**. Alternatively, you can log in manually using:

### 👤 Administrator Account
- **Email**: `admin@platform.com`
- **Password**: `adminpassword`
- **Permissions**: Full Dashboard Overview charts, Product CRUD management, Category creation, manual Stock Adjustments, and global Quotation/Order status timeline audits.

### 👤 Seller Account
- **Email**: `seller@platform.com`
- **Password**: `sellerpassword`
- **Permissions**: Browse Catalog, search/filter products, use the Live Unit Conversion Widget, add to checkout cart, save quotation invoice print sheets, and place sales orders.

---

## 📈 Future Scaling Considerations

If deploying this platform to handle millions of active items:
1. **Database Partitioning**: Partition the `inventory_logs` table by month/quarter since audit ledger counts grow exponentially.
2. **Redis Inventory Caching**: Cache available stock limits in Redis to prevent inventory race conditions during rapid checkouts. Use Lua scripts to atomically execute `DECRBY` on stock levels.
3. **ElasticSearch Integration**: Swap the SQL fuzzy search filters with ElasticSearch to handle millisecond catalog querying over millions of SKU rows.
# Quantify-Seller-Bussiness
