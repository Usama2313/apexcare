const { getDb } = require('../config/database');

const createSale = (req, res) => {
  try {
    const db = getDb();
    const {
      customer_id,
      customer_name,
      items, // array of { medicine_id, batch_id, quantity, sale_price, discount_percent }
      discount_amount = 0,
      tax_amount = 0,
      paid_amount = 0,
      payment_method = 'cash',
      payment_status = 'paid',
      notes = ''
    } = req.body;

    if (!items || !items.length) {
      return res.status(400).json({ success: false, message: 'Sale items cannot be empty' });
    }

    // Generate Invoice Number: e.g., INV-YYYYMMDD-XXXX
    const todayStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const countToday = db.prepare(`SELECT COUNT(*) as count FROM sales WHERE invoice_number LIKE ?`).get(`INV-${todayStr}%`);
    const invoiceNumber = `INV-${todayStr}-${String(countToday.count + 1).padStart(4, '0')}`;

    let totalAmount = 0;
    items.forEach(item => {
      const lineTotal = (item.quantity * item.sale_price) * (1 - (item.discount_percent || 0) / 100);
      totalAmount += lineTotal;
    });

    const netAmount = Math.max(0, totalAmount - parseFloat(discount_amount) + parseFloat(tax_amount));
    const paid = parseFloat(paid_amount) || (payment_status === 'paid' ? netAmount : 0);
    const changeAmount = Math.max(0, paid - netAmount);

    let actualPaymentStatus = payment_status;
    if (paid >= netAmount) {
      actualPaymentStatus = 'paid';
    } else if (paid > 0 && paid < netAmount) {
      actualPaymentStatus = 'partial';
    } else {
      actualPaymentStatus = 'credit';
    }

    const transaction = db.transaction(() => {
      // 1. Insert into sales
      const saleResult = db.prepare(`
        INSERT INTO sales (
          invoice_number, customer_id, customer_name, total_amount,
          discount_amount, tax_amount, net_amount, paid_amount,
          change_amount, payment_method, payment_status, notes, user_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        invoiceNumber,
        customer_id || null,
        customer_name || 'Walk-in Customer',
        totalAmount,
        discount_amount,
        tax_amount,
        netAmount,
        paid,
        changeAmount,
        payment_method,
        actualPaymentStatus,
        notes,
        req.user ? req.user.id : null
      );

      const saleId = saleResult.lastInsertRowid;

      // 2. Insert items and decrement stock
      const insertItem = db.prepare(`
        INSERT INTO sale_items (
          sale_id, medicine_id, batch_id, medicine_name, batch_number,
          quantity, sale_price, discount_percent, total_amount
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      const updateBatchStock = db.prepare(`
        UPDATE medicine_batches 
        SET quantity = quantity - ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `);

      for (const item of items) {
        // Fetch medicine & batch details
        const med = db.prepare('SELECT name FROM medicines WHERE id = ?').get(item.medicine_id);
        const batch = db.prepare('SELECT batch_number, quantity FROM medicine_batches WHERE id = ?').get(item.batch_id);

        if (!batch) {
          throw new Error(`Batch not found for item medicine ID: ${item.medicine_id}`);
        }
        if (batch.quantity < item.quantity) {
          throw new Error(`Insufficient stock for ${med ? med.name : 'item'} (Batch: ${batch.batch_number}). Available: ${batch.quantity}, Requested: ${item.quantity}`);
        }

        const lineTotal = (item.quantity * item.sale_price) * (1 - (item.discount_percent || 0) / 100);

        insertItem.run(
          saleId,
          item.medicine_id,
          item.batch_id,
          med ? med.name : 'Unknown',
          batch.batch_number,
          item.quantity,
          item.sale_price,
          item.discount_percent || 0,
          lineTotal
        );

        updateBatchStock.run(item.quantity, item.batch_id);
      }

      // 3. Update customer balance if credit/partial
      if (customer_id && actualPaymentStatus !== 'paid') {
        const remainingDue = netAmount - paid;
        db.prepare(`
          UPDATE customers 
          SET balance = balance + ?, updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `).run(remainingDue, customer_id);
      }

      return saleId;
    });

    const saleId = transaction();

    // Fetch complete created sale
    const sale = db.prepare('SELECT * FROM sales WHERE id = ?').get(saleId);
    const saleItems = db.prepare('SELECT * FROM sale_items WHERE sale_id = ?').all(saleId);

    res.status(201).json({
      success: true,
      message: 'Sale completed successfully',
      data: { ...sale, items: saleItems }
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

const getAllSales = (req, res) => {
  try {
    const db = getDb();
    const { from_date, to_date, customer_id, search, limit = 100 } = req.query;

    let query = `
      SELECT s.*, u.name as cashier_name, c.phone as customer_phone
      FROM sales s
      LEFT JOIN users u ON s.user_id = u.id
      LEFT JOIN customers c ON s.customer_id = c.id
      WHERE 1=1
    `;
    const params = [];

    if (from_date) {
      query += ` AND DATE(s.created_at) >= ?`;
      params.push(from_date);
    }
    if (to_date) {
      query += ` AND DATE(s.created_at) <= ?`;
      params.push(to_date);
    }
    if (customer_id) {
      query += ` AND s.customer_id = ?`;
      params.push(customer_id);
    }
    if (search) {
      query += ` AND (s.invoice_number LIKE ? OR s.customer_name LIKE ?)`;
      params.push(`%${search}%`, `%${search}%`);
    }

    query += ` ORDER BY s.id DESC LIMIT ?`;
    params.push(parseInt(limit));

    const sales = db.prepare(query).all(...params);
    res.json({ success: true, data: sales });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getSaleById = (req, res) => {
  try {
    const db = getDb();
    const sale = db.prepare(`
      SELECT s.*, u.name as cashier_name, c.phone as customer_phone, c.address as customer_address
      FROM sales s
      LEFT JOIN users u ON s.user_id = u.id
      LEFT JOIN customers c ON s.customer_id = c.id
      WHERE s.id = ?
    `).get(req.params.id);

    if (!sale) {
      return res.status(404).json({ success: false, message: 'Sale invoice not found' });
    }

    const items = db.prepare(`
      SELECT si.*, m.generic_name, m.unit
      FROM sale_items si
      LEFT JOIN medicines m ON si.medicine_id = m.id
      WHERE si.sale_id = ?
    `).all(req.params.id);

    res.json({ success: true, data: { ...sale, items } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getTodaySalesSummary = (req, res) => {
  try {
    const db = getDb();
    const today = new Date().toISOString().split('T')[0];

    const summary = db.prepare(`
      SELECT 
        COUNT(*) as total_invoices,
        COALESCE(SUM(net_amount), 0) as total_sales,
        COALESCE(SUM(paid_amount), 0) as cash_collected,
        COALESCE(SUM(discount_amount), 0) as total_discount
      FROM sales
      WHERE DATE(created_at) = ?
    `).get(today);

    res.json({ success: true, data: summary });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const returnSaleItem = (req, res) => {
  try {
    const db = getDb();
    const { sale_id, item_id, quantity, reason } = req.body;

    const item = db.prepare('SELECT * FROM sale_items WHERE id = ? AND sale_id = ?').get(item_id, sale_id);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Sale item not found' });
    }

    if (quantity > item.quantity) {
      return res.status(400).json({ success: false, message: 'Return quantity exceeds purchased quantity' });
    }

    const returnTx = db.transaction(() => {
      // 1. Re-increment batch stock if batch exists
      if (item.batch_id) {
        db.prepare('UPDATE medicine_batches SET quantity = quantity + ? WHERE id = ?').run(quantity, item.batch_id);
      }

      // 2. Adjust or log return
      db.prepare(`
        INSERT INTO stock_adjustments (medicine_id, batch_id, adjustment_type, quantity, reason, user_id)
        VALUES (?, ?, 'return', ?, ?, ?)
      `).run(item.medicine_id, item.batch_id, quantity, reason || `Sale Return from Inv #${sale_id}`, req.user ? req.user.id : null);
    });

    returnTx();
    res.json({ success: true, message: 'Item returned to stock successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { createSale, getAllSales, getSaleById, getTodaySalesSummary, returnSaleItem };
