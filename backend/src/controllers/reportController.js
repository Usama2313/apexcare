const { getDb } = require('../config/database');

const getDashboardKPIs = (req, res) => {
  try {
    const db = getDb();
    const today = new Date().toISOString().split('T')[0];
    const firstDayOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0];
    const todayIn90Days = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    // Today sales
    const todaySales = db.prepare(`
      SELECT 
        COUNT(*) as count, 
        COALESCE(SUM(net_amount), 0) as total,
        COALESCE(SUM(paid_amount), 0) as collected
      FROM sales 
      WHERE DATE(created_at) = ?
    `).get(today);

    // Month sales
    const monthSales = db.prepare(`
      SELECT 
        COUNT(*) as count, 
        COALESCE(SUM(net_amount), 0) as total
      FROM sales 
      WHERE DATE(created_at) >= ?
    `).get(firstDayOfMonth);

    // Month purchases
    const monthPurchases = db.prepare(`
      SELECT 
        COUNT(*) as count, 
        COALESCE(SUM(net_amount), 0) as total
      FROM purchases 
      WHERE DATE(created_at) >= ?
    `).get(firstDayOfMonth);

    // Medicine stats
    const totalMedicines = db.prepare('SELECT COUNT(*) as count FROM medicines WHERE is_active = 1').get();
    
    // Total stock valuation
    const stockValuation = db.prepare(`
      SELECT 
        COALESCE(SUM(quantity * purchase_price), 0) as purchase_value,
        COALESCE(SUM(quantity * sale_price), 0) as retail_value
      FROM medicine_batches 
      WHERE quantity > 0
    `).get();

    // Low stock count (<= 10)
    const lowStockCount = db.prepare(`
      SELECT COUNT(DISTINCT m.id) as count 
      FROM medicines m
      LEFT JOIN medicine_batches mb ON m.id = mb.medicine_id
      WHERE m.is_active = 1
      GROUP BY m.id
      HAVING COALESCE(SUM(mb.quantity), 0) <= 10
    `).all();

    // Expiring within 90 days
    const expiringSoon = db.prepare(`
      SELECT COUNT(*) as count 
      FROM medicine_batches 
      WHERE expiry_date <= ? AND expiry_date >= ? AND quantity > 0
    `).get(todayIn90Days, today);

    // Recent 7 days sales for trend chart
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const dailyTrend = db.prepare(`
      SELECT 
        DATE(created_at) as date,
        COALESCE(SUM(net_amount), 0) as sales,
        COUNT(*) as transactions
      FROM sales
      WHERE DATE(created_at) >= ?
      GROUP BY DATE(created_at)
      ORDER BY date ASC
    `).all(sevenDaysAgo);

    // Recent 5 Sales
    const recentSales = db.prepare(`
      SELECT s.id, s.invoice_number, s.customer_name, s.net_amount, s.payment_method, s.payment_status, s.created_at
      FROM sales s
      ORDER BY s.id DESC LIMIT 5
    `).all();

    // Low stock items list (top 5 for widget)
    const lowStockList = db.prepare(`
      SELECT m.id, m.name, m.generic_name, m.rack_location,
        COALESCE(SUM(mb.quantity), 0) as total_stock
      FROM medicines m
      LEFT JOIN medicine_batches mb ON m.id = mb.medicine_id
      WHERE m.is_active = 1
      GROUP BY m.id
      HAVING total_stock <= 10
      ORDER BY total_stock ASC LIMIT 5
    `).all();

    res.json({
      success: true,
      data: {
        today_sales: todaySales.total,
        today_invoices: todaySales.count,
        today_collected: todaySales.collected,
        month_sales: monthSales.total,
        month_purchases: monthPurchases.total,
        total_medicines: totalMedicines.count,
        stock_purchase_value: stockValuation.purchase_value,
        stock_retail_value: stockValuation.retail_value,
        low_stock_count: lowStockCount.length,
        expiring_soon_count: expiringSoon.count,
        daily_trend: dailyTrend,
        recent_sales: recentSales,
        low_stock_items: lowStockList
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getSalesReport = (req, res) => {
  try {
    const db = getDb();
    const { from_date, to_date } = req.query;

    let dateFilter = '';
    const params = [];
    if (from_date && to_date) {
      dateFilter = ` AND DATE(s.created_at) BETWEEN ? AND ? `;
      params.push(from_date, to_date);
    }

    const sales = db.prepare(`
      SELECT s.*, u.name as cashier_name
      FROM sales s
      LEFT JOIN users u ON s.user_id = u.id
      WHERE 1=1 ${dateFilter}
      ORDER BY s.id DESC
    `).all(...params);

    const summary = db.prepare(`
      SELECT 
        COUNT(*) as total_orders,
        COALESCE(SUM(total_amount), 0) as gross_sales,
        COALESCE(SUM(discount_amount), 0) as total_discounts,
        COALESCE(SUM(tax_amount), 0) as total_tax,
        COALESCE(SUM(net_amount), 0) as net_sales,
        COALESCE(SUM(paid_amount), 0) as total_collected
      FROM sales s
      WHERE 1=1 ${dateFilter}
    `).get(...params);

    res.json({ success: true, data: { summary, sales } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getPurchaseReport = (req, res) => {
  try {
    const db = getDb();
    const { from_date, to_date } = req.query;

    let dateFilter = '';
    const params = [];
    if (from_date && to_date) {
      dateFilter = ` AND DATE(p.created_at) BETWEEN ? AND ? `;
      params.push(from_date, to_date);
    }

    const purchases = db.prepare(`
      SELECT p.*, s.name as supplier_name
      FROM purchases p
      LEFT JOIN suppliers s ON p.supplier_id = s.id
      WHERE 1=1 ${dateFilter}
      ORDER BY p.id DESC
    `).all(...params);

    const summary = db.prepare(`
      SELECT 
        COUNT(*) as total_orders,
        COALESCE(SUM(total_amount), 0) as gross_purchases,
        COALESCE(SUM(discount_amount), 0) as total_discounts,
        COALESCE(SUM(net_amount), 0) as net_purchases,
        COALESCE(SUM(paid_amount), 0) as total_paid
      FROM purchases p
      WHERE 1=1 ${dateFilter}
    `).get(...params);

    res.json({ success: true, data: { summary, purchases } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getProfitLossReport = (req, res) => {
  try {
    const db = getDb();
    const { from_date, to_date } = req.query;

    let dateFilter = '';
    const params = [];
    if (from_date && to_date) {
      dateFilter = ` AND DATE(s.created_at) BETWEEN ? AND ? `;
      params.push(from_date, to_date);
    }

    // Calculate revenue and Cost of Goods Sold (COGS)
    const profitData = db.prepare(`
      SELECT 
        COALESCE(SUM(si.total_amount), 0) as total_revenue,
        COALESCE(SUM(si.quantity * COALESCE(mb.purchase_price, 0)), 0) as cogs
      FROM sale_items si
      JOIN sales s ON si.sale_id = s.id
      LEFT JOIN medicine_batches mb ON si.batch_id = mb.id
      WHERE 1=1 ${dateFilter}
    `).get(...params);

    const totalSalesDiscounts = db.prepare(`
      SELECT COALESCE(SUM(discount_amount), 0) as discounts
      FROM sales s
      WHERE 1=1 ${dateFilter}
    `).get(...params);

    const netRevenue = (profitData.total_revenue || 0) - (totalSalesDiscounts.discounts || 0);
    const grossProfit = netRevenue - (profitData.cogs || 0);
    const profitMargin = netRevenue > 0 ? ((grossProfit / netRevenue) * 100).toFixed(2) : 0;

    res.json({
      success: true,
      data: {
        total_revenue: netRevenue,
        cogs: profitData.cogs || 0,
        gross_profit: grossProfit,
        profit_margin_percent: parseFloat(profitMargin),
        discounts_given: totalSalesDiscounts.discounts || 0
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getTopSellingMedicines = (req, res) => {
  try {
    const db = getDb();
    const topMedicines = db.prepare(`
      SELECT 
        si.medicine_id,
        si.medicine_name,
        SUM(si.quantity) as total_units_sold,
        SUM(si.total_amount) as total_revenue
      FROM sale_items si
      GROUP BY si.medicine_id
      ORDER BY total_units_sold DESC
      LIMIT 10
    `).all();

    res.json({ success: true, data: topMedicines });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { getDashboardKPIs, getSalesReport, getPurchaseReport, getProfitLossReport, getTopSellingMedicines };
