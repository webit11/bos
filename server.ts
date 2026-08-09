import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
import { db } from "./server/db";
import * as schema from "./server/db/schema";
import { initializeAndSeedDb } from "./server/db/seed";
import { eq } from "drizzle-orm";

dotenv.config();

async function startServer() {
  // Initialize SQLite database and seed initial data if needed
  try {
    initializeAndSeedDb();
  } catch (err) {
    console.error("Failed to initialize SQLite database:", err);
  }

  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: "50mb" }));

  // --- SQLite REST API Endpoints ---

  // Health check & DB status
  app.get("/api/db/status", (req, res) => {
    try {
      const brands = db.select().from(schema.brandsTable).all();
      const products = db.select().from(schema.productsTable).all();
      const orders = db.select().from(schema.ordersTable).all();

      res.json({
        status: "ok",
        database: "SQLite (Drizzle ORM)",
        counts: {
          brands: brands.length,
          products: products.length,
          orders: orders.length,
        }
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Get full initial dataset from SQLite
  app.get("/api/db/all", (req, res) => {
    try {
      const brandsRaw = db.select().from(schema.brandsTable).all();
      const branchesRaw = db.select().from(schema.branchesTable).all();
      const warehouses = db.select().from(schema.warehousesTable).all();
      const categories = db.select().from(schema.categoriesTable).all();
      const usersRaw = db.select().from(schema.usersTable).all();
      const ingredientsRaw = db.select().from(schema.ingredientsTable).all();
      const productsRaw = db.select().from(schema.productsTable).all();
      const expenses = db.select().from(schema.expensesTable).all();
      const ordersRaw = db.select().from(schema.ordersTable).all();
      const transfersRaw = db.select().from(schema.transfersTable).all();
      const attendance = db.select().from(schema.attendanceTable).all();
      const shifts = db.select().from(schema.shiftsTable).all();
      const tenantsRaw = db.select().from(schema.tenantsTable).all();
      const subscriptionPlansRaw = db.select().from(schema.subscriptionPlansTable).all();
      const announcements = db.select().from(schema.announcementsTable).all();

      const brands = brandsRaw.map(b => ({
        ...b,
        receiptSettings: b.receiptSettings ? JSON.parse(b.receiptSettings) : undefined
      }));

      const branches = branchesRaw.map(b => ({
        ...b,
        receiptSettings: b.receiptSettings ? JSON.parse(b.receiptSettings) : undefined
      }));

      const users = usersRaw.map(u => ({
        ...u,
        isClockedIn: Boolean(u.isClockedIn),
        branchIds: u.branchIds ? JSON.parse(u.branchIds) : undefined,
        warehouseIds: u.warehouseIds ? JSON.parse(u.warehouseIds) : undefined,
      }));

      const ingredients = ingredientsRaw.map(i => ({
        ...i,
        stocks: i.stocks ? JSON.parse(i.stocks) : {}
      }));

      const products = productsRaw.map(p => ({
        ...p,
        recipe: p.recipe ? JSON.parse(p.recipe) : [],
        toppings: p.toppings ? JSON.parse(p.toppings) : [],
        variants: p.variants ? JSON.parse(p.variants) : [],
      }));

      const orders = ordersRaw.map(o => ({
        ...o,
        items: o.items ? JSON.parse(o.items) : []
      }));

      const transfers = transfersRaw.map(t => ({
        ...t,
        items: t.items ? JSON.parse(t.items) : []
      }));

      const tenants = tenantsRaw.map(t => ({
        ...t,
        modulesEnabled: t.modulesEnabled ? JSON.parse(t.modulesEnabled) : []
      }));

      const subscriptionPlans = subscriptionPlansRaw.map(s => ({
        ...s,
        features: s.features ? JSON.parse(s.features) : [],
        isPopular: Boolean(s.isPopular)
      }));

      res.json({
        brands,
        branches,
        warehouses,
        categories,
        users,
        ingredients,
        products,
        expenses,
        orders,
        transfers,
        attendance,
        shifts,
        tenants,
        subscriptionPlans,
        announcements
      });
    } catch (err: any) {
      console.error("Failed to fetch SQLite data:", err);
      res.status(500).json({ error: err.message });
    }
  });

  // Create Order in SQLite
  app.post("/api/orders", (req, res) => {
    try {
      const order = req.body;
      db.insert(schema.ordersTable).values({
        id: order.id,
        brandId: order.brandId,
        branchId: order.branchId,
        orderNumber: order.orderNumber,
        totalAmount: order.totalAmount,
        paymentMethod: order.paymentMethod,
        items: JSON.stringify(order.items || []),
        createdAt: order.createdAt,
        cashierName: order.cashierName || '',
        customerName: order.customerName || '',
        subtotal: order.subtotal || order.totalAmount,
        discount: order.discount || 0,
        tax: order.tax || 0,
        status: order.status || 'completed'
      }).run();

      res.json({ success: true, order });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Create or update Product in SQLite
  app.post("/api/products", (req, res) => {
    try {
      const p = req.body;
      db.insert(schema.productsTable).values({
        id: p.id,
        brandId: p.brandId,
        name: p.name,
        category: p.category,
        price: p.price,
        hpp: p.hpp || 0,
        description: p.description || '',
        image: p.image || '',
        recipe: p.recipe ? JSON.stringify(p.recipe) : null,
        toppings: p.toppings ? JSON.stringify(p.toppings) : null,
        variants: p.variants ? JSON.stringify(p.variants) : null,
        status: p.status || 'active'
      }).onConflictDoUpdate({
        target: schema.productsTable.id,
        set: {
          name: p.name,
          category: p.category,
          price: p.price,
          hpp: p.hpp || 0,
          description: p.description || '',
          image: p.image || '',
          recipe: p.recipe ? JSON.stringify(p.recipe) : null,
          toppings: p.toppings ? JSON.stringify(p.toppings) : null,
          variants: p.variants ? JSON.stringify(p.variants) : null,
          status: p.status || 'active'
        }
      }).run();

      res.json({ success: true, product: p });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Delete Product from SQLite
  app.delete("/api/products/:id", (req, res) => {
    try {
      db.delete(schema.productsTable).where(eq(schema.productsTable.id, req.params.id)).run();
      res.json({ success: true, id: req.params.id });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Upsert & Delete Ingredients
  app.post("/api/ingredients", (req, res) => {
    try {
      const ing = req.body;
      db.insert(schema.ingredientsTable).values({
        id: ing.id,
        brandId: ing.brandId,
        name: ing.name,
        category: ing.category,
        unit: ing.unit,
        purchaseUnit: ing.purchaseUnit || '',
        purchasePrice: ing.purchasePrice || 0,
        purchaseQuantity: ing.purchaseQuantity || 0,
        minStock: ing.minStock || 0,
        costPerUnit: ing.costPerUnit || 0,
        stocks: JSON.stringify(ing.stocks || {}),
        status: ing.status || 'active',
        notes: ing.notes || ''
      }).onConflictDoUpdate({
        target: schema.ingredientsTable.id,
        set: {
          name: ing.name,
          category: ing.category,
          unit: ing.unit,
          purchaseUnit: ing.purchaseUnit || '',
          purchasePrice: ing.purchasePrice || 0,
          purchaseQuantity: ing.purchaseQuantity || 0,
          minStock: ing.minStock || 0,
          costPerUnit: ing.costPerUnit || 0,
          stocks: JSON.stringify(ing.stocks || {}),
          status: ing.status || 'active',
          notes: ing.notes || ''
        }
      }).run();
      res.json({ success: true, ingredient: ing });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete("/api/ingredients/:id", (req, res) => {
    try {
      db.delete(schema.ingredientsTable).where(eq(schema.ingredientsTable.id, req.params.id)).run();
      res.json({ success: true, id: req.params.id });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Upsert & Delete Expenses
  app.post("/api/expenses", (req, res) => {
    try {
      const ex = req.body;
      db.insert(schema.expensesTable).values({
        id: ex.id,
        brandId: ex.brandId,
        branchId: ex.branchId,
        category: ex.category,
        amount: ex.amount,
        description: ex.notes || '',
        date: ex.date,
        proofUrl: ex.receiptPhoto || ''
      }).onConflictDoUpdate({
        target: schema.expensesTable.id,
        set: {
          category: ex.category,
          amount: ex.amount,
          description: ex.notes || '',
          date: ex.date,
          proofUrl: ex.receiptPhoto || ''
        }
      }).run();
      res.json({ success: true, expense: ex });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete("/api/expenses/:id", (req, res) => {
    try {
      db.delete(schema.expensesTable).where(eq(schema.expensesTable.id, req.params.id)).run();
      res.json({ success: true, id: req.params.id });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Upsert & Delete Users
  app.post("/api/users", (req, res) => {
    try {
      const u = req.body;
      db.insert(schema.usersTable).values({
        id: u.id,
        username: u.username,
        email: u.email,
        password: u.password || 'password',
        name: u.name,
        role: u.role,
        brandId: u.brandId,
        branchId: u.branchId,
        avatar: u.avatar || '',
        isClockedIn: u.isClockedIn ? 1 : 0,
        currentShiftId: u.currentShiftId || null,
        status: u.status || 'active',
        phone: u.phone || '',
        branchIds: u.branchIds ? JSON.stringify(u.branchIds) : null,
        warehouseId: u.warehouseId || null,
        warehouseIds: u.warehouseIds ? JSON.stringify(u.warehouseIds) : null,
        shift: u.shift || '',
        salaryType: u.salaryType || null,
        employmentStatus: u.employmentStatus || null,
        baseSalary: u.baseSalary || 0
      }).onConflictDoUpdate({
        target: schema.usersTable.id,
        set: {
          name: u.name,
          email: u.email,
          role: u.role,
          brandId: u.brandId,
          branchId: u.branchId,
          status: u.status || 'active',
          phone: u.phone || ''
        }
      }).run();
      res.json({ success: true, user: u });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete("/api/users/:id", (req, res) => {
    try {
      db.delete(schema.usersTable).where(eq(schema.usersTable.id, req.params.id)).run();
      res.json({ success: true, id: req.params.id });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // API route for Gemini Insights
  app.post("/api/reports/insights", async (req, res) => {
    try {
      const { metrics } = req.body;
      if (!metrics) {
        return res.status(400).json({ error: "Metrics are required." });
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({ error: "GEMINI_API_KEY is not configured on the server." });
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });

      const prompt = `You are a professional Business Intelligence Analyst and CFO for a high-performing Multi-brand Coffee and Beverage Retail company.
Analyze the following financial and business operational metrics for the selected period and provide 3-4 highly specific, actionable, and data-driven strategic recommendations to optimize revenue, control operational costs, manage inventory, and improve profitability.

METRICS FOR ANALYSIS:
- Total Revenue: Rp ${metrics.revenue.toLocaleString('id-ID')}
- Total Cost of Goods Sold (COGS): Rp ${metrics.cogs.toLocaleString('id-ID')}
- Gross Profit: Rp ${metrics.grossProfit.toLocaleString('id-ID')} (Margin: ${metrics.grossMargin.toFixed(1)}%)
- Total Expenses (Operational + Payroll): Rp ${metrics.totalExpenses.toLocaleString('id-ID')}
- Net Profit: Rp ${metrics.netProfit.toLocaleString('id-ID')} (Margin: ${metrics.netMargin.toFixed(1)}%)
- Total Transactions: ${metrics.transactionsCount}
- Average Order Value (AOV): Rp ${metrics.averageOrderValue.toLocaleString('id-ID')}
- Current Total Inventory Value: Rp ${metrics.totalInventoryValue.toLocaleString('id-ID')}
- Total Safety Stock Alert (Low Stock Items): ${metrics.lowStockCount} items
- Estimated Restock Cost: Rp ${metrics.restockCost.toLocaleString('id-ID')}
- Net Inflow/Outflow Ratio: ${metrics.inflowOutflowRatio.toFixed(2)}x

Please structure your response using clean Markdown with the following sections:
1. **Financial Health Diagnosis**: A concise, objective assessment of the current margins and expense-to-revenue ratio.
2. **Operational Efficiency & Cost Levers**: Analysis of COGS and operating expenses, identifying areas of potential leakage.
3. **Inventory & Procurement Strategy**: Tactical recommendations based on safety stock alerts and restock costs.
4. **Actionable Growth Initiatives**: Strategic moves to increase AOV or transaction volume.

Use a professional, constructive, and highly analytical tone. Speak directly to the business owner in Indonesian. Do not output generic advice.`;

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
      });

      const insights = response.text || "No insights generated.";
      res.json({ insights });
    } catch (error: any) {
      console.error("Gemini API Error:", error);
      res.status(500).json({ error: error.message || "Failed to generate business insights." });
    }
  });

  // Serve static assets or use Vite in dev mode
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
