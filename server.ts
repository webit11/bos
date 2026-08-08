import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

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
