const { getDb } = require('../config/database');

const getInventory = (req, res) => {
  try {
    const db = getDb();
    const { search } = req.query;

    let query = `
      SELECT m.id as medicine_id, m.name, m.generic_name, m.unit, m.rack_location,
        c.name as category_name,
        mb.id as batch_id, mb.batch_number, mb.expiry_date, mb.quantity,
        mb.purchase_price, mb.sale_price, mb.mrp, mb.low_stock_alert,
        julianday(mb.expiry_date) - julianday('now') as days_to_expiry
      FROM medicines m
      LEFT JOIN categories c ON m.category_id = c.id
      JOIN medicine_batches mb ON m.id = mb.medicine_id
      WHERE m.is_active = 1
    `;
    const params = [];

    if (search) {
      query += ` AND (m.name LIKE ? OR mb.batch_number LIKE ?)`;
      params.push(`%${search}%`, `%${search}%`);
    }

    query += ` ORDER BY m.name, mb.expiry_date ASC`;
    const inventory = db.prepare(query).all(...params);
    res.json({ success: true, data: inventory });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getBatchesByMedicine = (req, res) => {
  try {
    const db = getDb();
    const batches = db.prepare(`
      SELECT mb.*, m.name as medicine_name
      FROM medicine_batches mb
      JOIN medicines m ON mb.medicine_id = m.id
      WHERE mb.medicine_id = ?
      ORDER BY mb.expiry_date ASC
    `).all(req.params.medicineId);
    res.json({ success: true, data: batches });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const addBatch = (req, res) => {
  try {
    const db = getDb();
    const { medicine_id, batch_number, expiry_date, quantity, purchase_price, sale_price, mrp, low_stock_alert } = req.body;

    if (!medicine_id || !batch_number || !expiry_date || !quantity || !purchase_price || !sale_price) {
      return res.status(400).json({ success: false, message: 'Required fields missing' });
    }

    const result = db.prepare(`
      INSERT INTO medicine_batches (medicine_id, batch_number, expiry_date, quantity, purchase_price, sale_price, mrp, low_stock_alert)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(medicine_id, batch_number, expiry_date, quantity, purchase_price, sale_price, mrp, low_stock_alert || 10);

    const batch = db.prepare('SELECT * FROM medicine_batches WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ success: true, message: 'Batch added successfully', data: batch });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const updateBatch = (req, res) => {
  try {
    const db = getDb();
    const { batch_number, expiry_date, quantity, purchase_price, sale_price, mrp, low_stock_alert } = req.body;

    db.prepare(`
      UPDATE medicine_batches SET batch_number=?, expiry_date=?, quantity=?, purchase_price=?,
        sale_price=?, mrp=?, low_stock_alert=?, updated_at=CURRENT_TIMESTAMP
      WHERE id=?
    `).run(batch_number, expiry_date, quantity, purchase_price, sale_price, mrp, low_stock_alert, req.params.id);

    const batch = db.prepare('SELECT * FROM medicine_batches WHERE id = ?').get(req.params.id);
    res.json({ success: true, message: 'Batch updated successfully', data: batch });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const adjustStock = (req, res) => {
  try {
    const db = getDb();
    const { medicine_id, batch_id, adjustment_type, quantity, reason } = req.body;

    const batch = db.prepare('SELECT * FROM medicine_batches WHERE id = ?').get(batch_id);
    if (!batch) {
      return res.status(404).json({ success: false, message: 'Batch not found' });
    }

    let newQuantity = batch.quantity;
    if (adjustment_type === 'increase' || adjustment_type === 'opening') {
      newQuantity += parseInt(quantity);
    } else {
      newQuantity -= parseInt(quantity);
      if (newQuantity < 0) {
        return res.status(400).json({ success: false, message: 'Insufficient stock' });
      }
    }

    const adjustStock = db.transaction(() => {
      db.prepare('UPDATE medicine_batches SET quantity = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
        .run(newQuantity, batch_id);

      db.prepare(`
        INSERT INTO stock_adjustments (medicine_id, batch_id, adjustment_type, quantity, reason, user_id)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(medicine_id, batch_id, adjustment_type, quantity, reason, req.user.id);
    });

    adjustStock();
    res.json({ success: true, message: 'Stock adjusted successfully', data: { new_quantity: newQuantity } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getSummary = (req, res) => {
  try {
    const db = getDb();
    const today = new Date().toISOString().split('T')[0];
    const in30Days = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const in90Days = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    const totalMedicines = db.prepare('SELECT COUNT(*) as count FROM medicines WHERE is_active = 1').get();
    const totalBatches = db.prepare('SELECT COUNT(*) as count FROM medicine_batches WHERE quantity > 0').get();
    const totalValue = db.prepare('SELECT SUM(quantity * purchase_price) as value FROM medicine_batches WHERE quantity > 0').get();
    const lowStock = db.prepare(`
      SELECT COUNT(DISTINCT m.id) as count FROM medicines m
      JOIN medicine_batches mb ON m.id = mb.medicine_id
      WHERE m.is_active = 1
      GROUP BY m.id
      HAVING SUM(mb.quantity) <= 10
    `).all();
    const expiredCount = db.prepare(`
      SELECT COUNT(*) as count FROM medicine_batches WHERE expiry_date < ? AND quantity > 0
    `).get(today);
    const expiring30 = db.prepare(`
      SELECT COUNT(*) as count FROM medicine_batches WHERE expiry_date BETWEEN ? AND ? AND quantity > 0
    `).get(today, in30Days);
    const expiring90 = db.prepare(`
      SELECT COUNT(*) as count FROM medicine_batches WHERE expiry_date BETWEEN ? AND ? AND quantity > 0
    `).get(today, in90Days);

    res.json({
      success: true,
      data: {
        total_medicines: totalMedicines.count,
        total_batches: totalBatches.count,
        total_inventory_value: totalValue.value || 0,
        low_stock_count: lowStock.length,
        expired_count: expiredCount.count,
        expiring_in_30_days: expiring30.count,
        expiring_in_90_days: expiring90.count,
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { getInventory, getBatchesByMedicine, addBatch, updateBatch, adjustStock, getSummary };
