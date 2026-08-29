const { getDb } = require('../config/database');

const getAll = (req, res) => {
  try {
    const db = getDb();
    const { search, category_id, active } = req.query;
    
    let query = `
      SELECT m.*, c.name as category_name,
        COALESCE(SUM(mb.quantity), 0) as total_stock,
        MIN(mb.expiry_date) as nearest_expiry,
        MIN(mb.sale_price) as min_sale_price
      FROM medicines m
      LEFT JOIN categories c ON m.category_id = c.id
      LEFT JOIN medicine_batches mb ON m.id = mb.medicine_id AND mb.quantity > 0
      WHERE 1=1
    `;
    const params = [];

    if (search) {
      query += ` AND (m.name LIKE ? OR m.generic_name LIKE ? OR m.barcode LIKE ?)`;
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (category_id) {
      query += ` AND m.category_id = ?`;
      params.push(category_id);
    }
    if (active !== undefined) {
      query += ` AND m.is_active = ?`;
      params.push(active === 'true' ? 1 : 0);
    }

    query += ` GROUP BY m.id ORDER BY m.name`;

    const medicines = db.prepare(query).all(...params);
    res.json({ success: true, data: medicines });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getById = (req, res) => {
  try {
    const db = getDb();
    const medicine = db.prepare(`
      SELECT m.*, c.name as category_name,
        COALESCE(SUM(mb.quantity), 0) as total_stock
      FROM medicines m
      LEFT JOIN categories c ON m.category_id = c.id
      LEFT JOIN medicine_batches mb ON m.id = mb.medicine_id AND mb.quantity > 0
      WHERE m.id = ?
      GROUP BY m.id
    `).get(req.params.id);

    if (!medicine) {
      return res.status(404).json({ success: false, message: 'Medicine not found' });
    }

    const batches = db.prepare(`
      SELECT * FROM medicine_batches WHERE medicine_id = ? ORDER BY expiry_date ASC
    `).all(req.params.id);

    res.json({ success: true, data: { ...medicine, batches } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const create = (req, res) => {
  try {
    const db = getDb();
    const { name, generic_name, category_id, manufacturer, unit, pack_size, barcode, rack_location, description, how_it_works_en, how_it_works_ur } = req.body;

    if (!name) {
      return res.status(400).json({ success: false, message: 'Medicine name is required' });
    }

    const result = db.prepare(`
      INSERT INTO medicines (name, generic_name, category_id, manufacturer, unit, pack_size, barcode, rack_location, description, how_it_works_en, how_it_works_ur)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(name, generic_name, category_id, manufacturer, unit || 'strip', pack_size || 1, barcode, rack_location, description, how_it_works_en, how_it_works_ur);

    const medicine = db.prepare('SELECT * FROM medicines WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ success: true, message: 'Medicine created successfully', data: medicine });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const update = (req, res) => {
  try {
    const db = getDb();
    const { name, generic_name, category_id, manufacturer, unit, pack_size, barcode, rack_location, description, how_it_works_en, how_it_works_ur, is_active } = req.body;

    const existing = db.prepare('SELECT id FROM medicines WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Medicine not found' });
    }

    db.prepare(`
      UPDATE medicines SET name=?, generic_name=?, category_id=?, manufacturer=?, unit=?, pack_size=?,
        barcode=?, rack_location=?, description=?, how_it_works_en=?, how_it_works_ur=?, is_active=?, updated_at=CURRENT_TIMESTAMP
      WHERE id=?
    `).run(name, generic_name, category_id, manufacturer, unit, pack_size, barcode, rack_location, description, how_it_works_en, how_it_works_ur,
      is_active !== undefined ? (is_active ? 1 : 0) : 1, req.params.id);

    const medicine = db.prepare('SELECT * FROM medicines WHERE id = ?').get(req.params.id);
    res.json({ success: true, message: 'Medicine updated successfully', data: medicine });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const remove = (req, res) => {
  try {
    const db = getDb();
    const existing = db.prepare('SELECT id FROM medicines WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Medicine not found' });
    }

    // Soft delete
    db.prepare('UPDATE medicines SET is_active = 0, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(req.params.id);
    res.json({ success: true, message: 'Medicine deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getLowStock = (req, res) => {
  try {
    const db = getDb();
    const threshold = parseInt(req.query.threshold) || 10;
    const medicines = db.prepare(`
      SELECT m.id, m.name, m.generic_name, m.rack_location, c.name as category_name,
        COALESCE(SUM(mb.quantity), 0) as total_stock,
        MIN(mb.low_stock_alert) as alert_level
      FROM medicines m
      LEFT JOIN categories c ON m.category_id = c.id
      LEFT JOIN medicine_batches mb ON m.id = mb.medicine_id
      WHERE m.is_active = 1
      GROUP BY m.id
      HAVING total_stock <= ? AND total_stock >= 0
      ORDER BY total_stock ASC
    `).all(threshold);
    res.json({ success: true, data: medicines });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getExpiring = (req, res) => {
  try {
    const db = getDb();
    const days = parseInt(req.query.days) || 90;
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() + days);
    const cutoffStr = cutoffDate.toISOString().split('T')[0];
    const today = new Date().toISOString().split('T')[0];

    const batches = db.prepare(`
      SELECT mb.*, m.name as medicine_name, m.generic_name,
        julianday(mb.expiry_date) - julianday('now') as days_to_expiry
      FROM medicine_batches mb
      JOIN medicines m ON mb.medicine_id = m.id
      WHERE mb.expiry_date <= ? AND mb.expiry_date >= ? AND mb.quantity > 0
      ORDER BY mb.expiry_date ASC
    `).all(cutoffStr, today);

    res.json({ success: true, data: batches });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getCategories = (req, res) => {
  try {
    const db = getDb();
    const categories = db.prepare('SELECT * FROM categories ORDER BY name').all();
    res.json({ success: true, data: categories });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const searchMedicines = (req, res) => {
  try {
    const db = getDb();
    const { q } = req.query;
    if (!q) return res.json({ success: true, data: [] });

    const medicines = db.prepare(`
      SELECT m.id, m.name, m.generic_name, m.unit, m.barcode,
        COALESCE(SUM(mb.quantity), 0) as total_stock,
        MIN(mb.sale_price) as sale_price,
        MIN(mb.id) as batch_id,
        MIN(mb.batch_number) as batch_number,
        MIN(mb.expiry_date) as expiry_date,
        MIN(mb.purchase_price) as purchase_price
      FROM medicines m
      LEFT JOIN medicine_batches mb ON m.id = mb.medicine_id AND mb.quantity > 0
        AND mb.expiry_date >= date('now')
      WHERE m.is_active = 1 AND (m.name LIKE ? OR m.generic_name LIKE ? OR m.barcode = ?)
      GROUP BY m.id
      HAVING total_stock > 0
      ORDER BY m.name
      LIMIT 20
    `).all(`%${q}%`, `%${q}%`, q);

    res.json({ success: true, data: medicines });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { getAll, getById, create, update, remove, getLowStock, getExpiring, getCategories, searchMedicines };
