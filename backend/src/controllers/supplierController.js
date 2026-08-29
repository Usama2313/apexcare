const { getDb } = require('../config/database');

const getAllSuppliers = (req, res) => {
  try {
    const db = getDb();
    const { search, active } = req.query;

    let query = `
      SELECT s.*, 
        (SELECT COUNT(*) FROM purchases WHERE supplier_id = s.id) as total_orders,
        (SELECT COALESCE(SUM(net_amount), 0) FROM purchases WHERE supplier_id = s.id) as total_purchase_amount
      FROM suppliers s
      WHERE 1=1
    `;
    const params = [];

    if (search) {
      query += ` AND (s.name LIKE ? OR s.contact_person LIKE ? OR s.phone LIKE ? OR s.city LIKE ?)`;
      params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (active !== undefined) {
      query += ` AND s.is_active = ?`;
      params.push(active === 'true' ? 1 : 0);
    }

    query += ` ORDER BY s.name ASC`;
    const suppliers = db.prepare(query).all(...params);
    res.json({ success: true, data: suppliers });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getSupplierById = (req, res) => {
  try {
    const db = getDb();
    const supplier = db.prepare('SELECT * FROM suppliers WHERE id = ?').get(req.params.id);
    if (!supplier) {
      return res.status(404).json({ success: false, message: 'Supplier not found' });
    }

    const purchases = db.prepare(`
      SELECT * FROM purchases WHERE supplier_id = ? ORDER BY id DESC LIMIT 20
    `).all(req.params.id);

    res.json({ success: true, data: { ...supplier, purchases } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const createSupplier = (req, res) => {
  try {
    const db = getDb();
    const { name, contact_person, phone, email, address, city, balance } = req.body;

    if (!name) {
      return res.status(400).json({ success: false, message: 'Supplier name is required' });
    }

    const result = db.prepare(`
      INSERT INTO suppliers (name, contact_person, phone, email, address, city, balance)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(name, contact_person, phone, email, address, city, balance || 0);

    const supplier = db.prepare('SELECT * FROM suppliers WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ success: true, message: 'Supplier created successfully', data: supplier });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const updateSupplier = (req, res) => {
  try {
    const db = getDb();
    const { name, contact_person, phone, email, address, city, balance, is_active } = req.body;

    db.prepare(`
      UPDATE suppliers 
      SET name=?, contact_person=?, phone=?, email=?, address=?, city=?, balance=?, is_active=?, updated_at=CURRENT_TIMESTAMP
      WHERE id=?
    `).run(
      name, contact_person, phone, email, address, city,
      balance !== undefined ? balance : 0,
      is_active !== undefined ? (is_active ? 1 : 0) : 1,
      req.params.id
    );

    const supplier = db.prepare('SELECT * FROM suppliers WHERE id = ?').get(req.params.id);
    res.json({ success: true, message: 'Supplier updated successfully', data: supplier });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const recordSupplierPayment = (req, res) => {
  try {
    const db = getDb();
    const { amount, notes } = req.body;
    const supplierId = req.params.id;

    if (!amount || amount <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid payment amount' });
    }

    db.prepare(`
      UPDATE suppliers 
      SET balance = MAX(0, balance - ?), updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(amount, supplierId);

    const supplier = db.prepare('SELECT * FROM suppliers WHERE id = ?').get(supplierId);
    res.json({ success: true, message: 'Payment recorded successfully', data: supplier });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { getAllSuppliers, getSupplierById, createSupplier, updateSupplier, recordSupplierPayment };
