const { getDb } = require('../config/database');

const createPurchase = (req, res) => {
  try {
    const db = getDb();
    const {
      supplier_id,
      invoice_number,
      items, // array of { medicine_id, batch_number, expiry_date, quantity, purchase_price, sale_price, mrp }
      discount_amount = 0,
      tax_amount = 0,
      paid_amount = 0,
      payment_method = 'cash',
      payment_status = 'paid',
      notes = ''
    } = req.body;

    if (!supplier_id) {
      return res.status(400).json({ success: false, message: 'Supplier is required' });
    }
    if (!items || !items.length) {
      return res.status(400).json({ success: false, message: 'Purchase items cannot be empty' });
    }

    // Auto-generate invoice number if missing
    let invNum = invoice_number;
    if (!invNum) {
      const todayStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      const countPurchases = db.prepare(`SELECT COUNT(*) as count FROM purchases WHERE invoice_number LIKE ?`).get(`PUR-${todayStr}%`);
      invNum = `PUR-${todayStr}-${String(countPurchases.count + 1).padStart(4, '0')}`;
    }

    let totalAmount = 0;
    items.forEach(item => {
      totalAmount += (parseFloat(item.quantity) * parseFloat(item.purchase_price));
    });

    const netAmount = Math.max(0, totalAmount - parseFloat(discount_amount) + parseFloat(tax_amount));
    const paid = parseFloat(paid_amount) || 0;

    let actualPaymentStatus = payment_status;
    if (paid >= netAmount) {
      actualPaymentStatus = 'paid';
    } else if (paid > 0 && paid < netAmount) {
      actualPaymentStatus = 'partial';
    } else {
      actualPaymentStatus = 'pending';
    }

    const transaction = db.transaction(() => {
      // 1. Insert into purchases
      const purchaseResult = db.prepare(`
        INSERT INTO purchases (
          invoice_number, supplier_id, total_amount, discount_amount,
          tax_amount, net_amount, paid_amount, payment_status,
          payment_method, notes, user_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        invNum,
        supplier_id,
        totalAmount,
        discount_amount,
        tax_amount,
        netAmount,
        paid,
        actualPaymentStatus,
        payment_method,
        notes,
        req.user ? req.user.id : null
      );

      const purchaseId = purchaseResult.lastInsertRowid;

      // 2. Insert items and add to/update medicine_batches
      const insertItem = db.prepare(`
        INSERT INTO purchase_items (
          purchase_id, medicine_id, batch_number, expiry_date,
          quantity, purchase_price, sale_price, mrp, total_amount
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      for (const item of items) {
        const itemTotal = parseFloat(item.quantity) * parseFloat(item.purchase_price);

        insertItem.run(
          purchaseId,
          item.medicine_id,
          item.batch_number,
          item.expiry_date,
          item.quantity,
          item.purchase_price,
          item.sale_price,
          item.mrp || item.sale_price,
          itemTotal
        );

        // Check if batch already exists for this medicine and batch_number
        const existingBatch = db.prepare(`
          SELECT id, quantity FROM medicine_batches 
          WHERE medicine_id = ? AND batch_number = ?
        `).get(item.medicine_id, item.batch_number);

        if (existingBatch) {
          db.prepare(`
            UPDATE medicine_batches 
            SET quantity = quantity + ?, purchase_price = ?, sale_price = ?, expiry_date = ?, updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
          `).run(item.quantity, item.purchase_price, item.sale_price, item.expiry_date, existingBatch.id);
        } else {
          db.prepare(`
            INSERT INTO medicine_batches (
              medicine_id, batch_number, expiry_date, quantity,
              purchase_price, sale_price, mrp
            ) VALUES (?, ?, ?, ?, ?, ?, ?)
          `).run(
            item.medicine_id,
            item.batch_number,
            item.expiry_date,
            item.quantity,
            item.purchase_price,
            item.sale_price,
            item.mrp || item.sale_price
          );
        }
      }

      // 3. Update Supplier Balance if unpaid or partial
      const unpaidBalance = netAmount - paid;
      if (unpaidBalance > 0) {
        db.prepare(`
          UPDATE suppliers 
          SET balance = balance + ?, updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `).run(unpaidBalance, supplier_id);
      }

      return purchaseId;
    });

    const purchaseId = transaction();

    const purchase = db.prepare('SELECT * FROM purchases WHERE id = ?').get(purchaseId);
    const purchaseItems = db.prepare('SELECT * FROM purchase_items WHERE purchase_id = ?').all(purchaseId);

    res.status(201).json({
      success: true,
      message: 'Purchase recorded and inventory updated successfully',
      data: { ...purchase, items: purchaseItems }
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

const getAllPurchases = (req, res) => {
  try {
    const db = getDb();
    const { from_date, to_date, supplier_id, search, limit = 100 } = req.query;

    let query = `
      SELECT p.*, s.name as supplier_name, s.phone as supplier_phone, u.name as user_name
      FROM purchases p
      LEFT JOIN suppliers s ON p.supplier_id = s.id
      LEFT JOIN users u ON p.user_id = u.id
      WHERE 1=1
    `;
    const params = [];

    if (from_date) {
      query += ` AND DATE(p.created_at) >= ?`;
      params.push(from_date);
    }
    if (to_date) {
      query += ` AND DATE(p.created_at) <= ?`;
      params.push(to_date);
    }
    if (supplier_id) {
      query += ` AND p.supplier_id = ?`;
      params.push(supplier_id);
    }
    if (search) {
      query += ` AND (p.invoice_number LIKE ? OR s.name LIKE ?)`;
      params.push(`%${search}%`, `%${search}%`);
    }

    query += ` ORDER BY p.id DESC LIMIT ?`;
    params.push(parseInt(limit));

    const purchases = db.prepare(query).all(...params);
    res.json({ success: true, data: purchases });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getPurchaseById = (req, res) => {
  try {
    const db = getDb();
    const purchase = db.prepare(`
      SELECT p.*, s.name as supplier_name, s.contact_person, s.phone as supplier_phone, s.address as supplier_address, u.name as user_name
      FROM purchases p
      LEFT JOIN suppliers s ON p.supplier_id = s.id
      LEFT JOIN users u ON p.user_id = u.id
      WHERE p.id = ?
    `).get(req.params.id);

    if (!purchase) {
      return res.status(404).json({ success: false, message: 'Purchase invoice not found' });
    }

    const items = db.prepare(`
      SELECT pi.*, m.name as medicine_name, m.generic_name, m.unit
      FROM purchase_items pi
      LEFT JOIN medicines m ON pi.medicine_id = m.id
      WHERE pi.purchase_id = ?
    `).all(req.params.id);

    res.json({ success: true, data: { ...purchase, items } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { createPurchase, getAllPurchases, getPurchaseById };
