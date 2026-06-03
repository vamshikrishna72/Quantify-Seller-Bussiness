# Quantify SaaS — Architecture & Code Walkthrough Guide

Welcome to the Quantify Platform! This guide is written to help anyone—from absolute beginners to senior engineers—understand exactly how this project works, how the code is structured, and how the core business logic executes.

---

## 🛠️ The Technology Stack Simplified

Here is the tech stack we chose and why:

1. **Next.js 14 (App Router)**: A modern React framework. It allows us to build both frontend pages (client components) and backend logic (server components and server actions) in a single unified codebase.
2. **TypeScript**: Adds strong typing to JavaScript, preventing bugs before the code runs by catching type mismatches.
3. **Tailwind CSS**: A utility-first CSS framework for making custom, premium, responsive layouts.
4. **Prisma ORM**: A database translator. Instead of writing raw SQL commands (like `SELECT * FROM users`), we write type-safe queries using JavaScript/TypeScript objects.
5. **Neon PostgreSQL**: A cloud database. It stores the users, products, log ledgers, and transactions.
6. **Decimal.js**: A high-precision math library that prevents standard JavaScript floating-point errors (e.g., `0.1 + 0.2 === 0.30000000000000004` is avoided).

---

## 🏗️ Folder Structure Tour

Here is a map of the project files and what each directory is responsible for:

```text
d:\Assignment\
├── prisma/
│   ├── schema.prisma       # Database blueprints (tables, relations, enums)
│   ├── seed.js             # Script to populate mock products, users, and buyer
│   └── db-mock.json        # Local JSON database (Fallback database if PostgreSQL is offline)
├── lib/
│   ├── db-service.ts       # Database access queries (handles the Postgres-to-JSON fallback)
│   ├── pricing.ts          # Core Pricing Engine (conversions, formatting, currency math)
│   └── auth.ts             # Auth utilities (JWT cookie sessions, hashing passwords)
├── app/
│   ├── actions.ts          # Server Actions (backend database mutations triggered by forms)
│   ├── middleware.ts       # Route gatekeeper (checks JWT cookies to protect routes)
│   ├── layout.tsx          # Wrapper layout (global CSS, fonts, and notifications setup)
│   ├── login/              # Login portal page
│   ├── admin/              # Admin pages (dashboard, products, logs, transactions)
│   ├── seller/             # Seller pages (catalog, checkout, orders, quotations)
│   └── buyer/              # Buyer pages (client self-service portal, orders, quotations)
├── components/
│   ├── ui/                 # Reusable premium buttons, cards, dialogs, inputs, tabs
│   ├── analytics/          # Sales trend charts & depletion prediction calculators
│   ├── checkout/           # AI Pricing Copilot panel
│   └── buyer/              # B2B client self-service portal views
└── hooks/
    └── use-cart.ts         # Client cart state manager (synced with localStorage)
```

---

## 🔄 Core Flow: How Data Moves in the App

### 1. Authentication (Login & Route Protection)
- **Login**: When a user logs in via `/login`, `loginAction` (in [actions.ts](file:///d:/Assignment/app/actions.ts)) verifies their password against the database. If correct, it generates a secure JWT token and stores it in an HTTP-only browser cookie.
- **Middleware Check**: The [middleware.ts](file:///d:/Assignment/middleware.ts) acts as a gateway. When a user requests a URL like `/admin/...`, `/seller/...`, or `/buyer/...`, the middleware inspects the cookie. It validates user roles (`ADMIN`, `SELLER`, `BUYER`) and redirects unauthorized attempts to `/login`.

### 2. Dual-Database Fallback (Self-Healing Storage)
To make this project run instantly for anyone without needing to configure a cloud database first, we built a **self-healing data layer** inside [db-service.ts](file:///d:/Assignment/lib/db-service.ts):
- It checks if a `DATABASE_URL` is active. If yes, it talks directly to Neon PostgreSQL.
- If the cloud database is disconnected or offline, it catches the connection error and instantly falls back to reading/writing to [db-mock.json](file:///d:/Assignment/prisma/db-mock.json).
- **No setup required**: The app functions identically in both modes!

### 3. B2B Client Self-Service Portal (Buyer Role)
Buyers log in using their credentials and access the `/buyer` portal to review outstanding contracts and track deliveries:
- **Browse Catalog**: Inspect current warehouse stock availability and base wholesale pricing in a read-only catalog.
- **Quotation Offers**: Access quotes issued specifically to their email address. Review the transparent unit billing mathematical breakdowns and choose to **Approve & Place Order** (which automatically converts the quote to a real Sales Order and updates stock levels) or **Decline**.
- **Shipment Tracking**: Track current orders via a progress pipeline (Pending $\rightarrow$ Processing $\rightarrow$ Shipped $\rightarrow$ Delivered).

---

## 📐 How the Live Unit Conversion Math Works

Wholesale systems must calculate prices in varying units (e.g., selling Rice in kilograms, but tracking it in grams). 

To do this, we store all items in the database in **Internal Base Units**:
- **Weight** $\rightarrow$ Grams (`g`)
- **Volume** $\rightarrow$ Milliliters (`mL`)
- **Count** $\rightarrow$ Individual Units (`unit`)

### Math Example: Selling Premium Basmati Rice
1. Rice is set up with a base unit of **Grams (g)** and a base price of **₹0.04 per gram**.
2. A seller enters a quantity of **`2.5 kg`** in the catalog.
3. The **Pricing Engine** ([pricing.ts](file:///d:/Assignment/lib/pricing.ts)) looks up the multiplier factor for `kg` (which is `1000.0`):
   - **Stored Base Quantity** = $2.5 \times 1000 = 2500\text{ grams}$
4. The engine calculates the cost:
   - **Cost** = $2500\text{ grams} \times \text{₹}0.04/\text{gram} = \text{₹}100.00$
5. The UI shows this mathematical trace transparently to the user in real-time, explaining exactly how the price was derived.

---

## 🧠 Advanced Feature: AI Pricing Copilot

Located on the checkout page, the **AI Pricing Copilot** ([components/checkout/ai-copilot.tsx](file:///d:/Assignment/components/checkout/ai-copilot.tsx)) assists sellers by automatically proposing pricing strategies:
1. **Email Domain Analyzer**:
   - If the client's email domain is corporate (e.g., `anil@reliance.com`), it flags the client as a high-value B2B enterprise partner.
2. **Pricing Optimization Heuristic**:
   - Recommends a strategic B2B discount (+5%).
   - Recommends a volume-based discount (+5% if subtotal > ₹5,000, or +10% if subtotal > ₹15,000).
   - Recommends a freight weight volume discount if items exceed shipping limits.
3. **Drafts Proposal Emails**:
   - Creates a personalized email draft summarizing the order and presenting clear unit-conversion billing traces, which can be copied with one click.
4. **Applies Discount**:
   - The seller can apply the recommended discount, which recalculates the cart total instantly before finalizing the quotation or order.

---

## 📊 Advanced Feature: Predictive Stock Depletion (DSR)

For administrators, tracking simple stock levels is not enough. They need to know **when** a product will run out. The depletion forecasting engine inside [app/admin/page.tsx](file:///d:/Assignment/app/admin/page.tsx) handles this:
1. **Daily Sales Velocity**:
   - The system retrieves all checkout orders from the last 30 days and calculates how many units of each product are sold per day:
     $$ \text{Daily Velocity} = \frac{\text{Total Units Sold in 30 Days}}{30} $$
2. **Days of Stock Remaining (DSR)**:
   - Evaluates remaining stock life:
     $$ \text{DSR} = \frac{\text{Current Stock Quantity}}{\text{Daily Velocity}} $$
3. **Restock Recommender**:
   - If a product is depletion-threatened (e.g., will run out in less than 30 days), the advisor recommends a replenishment quantity to restore a 30-day safety stock buffer:
     $$ \text{Recommended Restock} = (\text{Daily Velocity} \times 30) - \text{Current Stock} $$
   - Admins can select threatened items and trigger `bulkRestockAction` to replenish the stock in a single click, logging audit records automatically.
