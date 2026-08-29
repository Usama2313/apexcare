const { getDb } = require('../config/database');

const getAllCustomers = (req, res) => {
  try {
    const db = getDb();
    const { search, active } = req.query;

    let query = `
      SELECT c.*, 
        (SELECT COUNT(*) FROM sales WHERE customer_id = c.id) as total_invoices,
        (SELECT COALESCE(SUM(net_amount), 0) FROM sales WHERE customer_id = c.id) as total_spent
      FROM customers c
      WHERE 1=1
    `;
    const params = [];

    if (search) {
      query += ` AND (c.name LIKE ? OR c.phone LIKE ? OR c.city LIKE ?)`;
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (active !== undefined) {
      query += ` AND c.is_active = ?`;
      params.push(active === 'true' ? 1 : 0);
    }

    query += ` ORDER BY c.name ASC`;
    const customers = db.prepare(query).all(...params);
    res.json({ success: true, data: customers });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getCustomerById = (req, res) => {
  try {
    const db = getDb();
    const customer = db.prepare('SELECT * FROM customers WHERE id = ?').get(req.params.id);
    if (!customer) {
      return res.status(404).json({ success: false, message: 'Customer not found' });
    }

    const sales = db.prepare(`
      SELECT * FROM sales WHERE customer_id = ? ORDER BY id DESC LIMIT 20
    `).all(req.params.id);

    res.json({ success: true, data: { ...customer, sales } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const createCustomer = (req, res) => {
  try {
    const db = getDb();
    const { name, phone, email, address, city, credit_limit, balance } = req.body;

    if (!name) {
      return res.status(400).json({ success: false, message: 'Customer name is required' });
    }

    const result = db.prepare(`
      INSERT INTO customers (name, phone, email, address, city, credit_limit, balance)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(name, phone, email, address, city, credit_limit || 0, balance || 0);

    const customer = db.prepare('SELECT * FROM customers WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ success: true, message: 'Customer created successfully', data: customer });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const updateCustomer = (req, res) => {
  try {
    const db = getDb();
    const { name, phone, email, address, city, credit_limit, balance, is_active } = req.body;

    db.prepare(`
      UPDATE customers 
      SET name=?, phone=?, email=?, address=?, city=?, credit_limit=?, balance=?, is_active=?, updated_at=CURRENT_TIMESTAMP
      WHERE id=?
    `).run(
      name, phone, email, address, city,
      credit_limit !== undefined ? credit_limit : 0,
      balance !== undefined ? balance : 0,
      is_active !== undefined ? (is_active ? 1 : 0) : 1,
      req.params.id
    );

    const customer = db.prepare('SELECT * FROM customers WHERE id = ?').get(req.params.id);
    res.json({ success: true, message: 'Customer updated successfully', data: customer });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const recordCustomerPayment = (req, res) => {
  try {
    const db = getDb();
    const { amount, notes } = req.body;
    const customerId = req.params.id;

    if (!amount || amount <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid payment amount' });
    }

    db.prepare(`
      UPDATE customers 
      SET balance = MAX(0, balance - ?), updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(amount, customerId);

    const customer = db.prepare('SELECT * FROM customers WHERE id = ?').get(customerId);
    res.json({ success: true, message: 'Payment recorded successfully', data: customer });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { getAllCustomers, getCustomerById, createCustomer, updateCustomer, recordCustomerPayment };
