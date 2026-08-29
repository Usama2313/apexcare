const bcrypt = require('bcryptjs');
const { getDb } = require('../config/database');

const getAllUsers = (req, res) => {
  try {
    const db = getDb();
    const users = db.prepare(`
      SELECT id, name, username, role, email, phone, is_active, created_at, updated_at
      FROM users
      ORDER BY name ASC
    `).all();
    res.json({ success: true, data: users });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const createUser = (req, res) => {
  try {
    const db = getDb();
    const { name, username, password, role, email, phone } = req.body;

    if (!name || !username || !password) {
      return res.status(400).json({ success: false, message: 'Name, username, and password are required' });
    }

    const hashedPassword = bcrypt.hashSync(password, 10);
    const result = db.prepare(`
      INSERT INTO users (name, username, password, role, email, phone)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(name, username, hashedPassword, role || 'cashier', email || '', phone || '');

    const user = db.prepare(`
      SELECT id, name, username, role, email, phone, is_active, created_at 
      FROM users WHERE id = ?
    `).get(result.lastInsertRowid);

    res.status(201).json({ success: true, message: 'User created successfully', data: user });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const updateUser = (req, res) => {
  try {
    const db = getDb();
    const { name, username, password, role, email, phone, is_active } = req.body;

    if (password) {
      const hashedPassword = bcrypt.hashSync(password, 10);
      db.prepare(`
        UPDATE users 
        SET name=?, username=?, password=?, role=?, email=?, phone=?, is_active=?, updated_at=CURRENT_TIMESTAMP
        WHERE id=?
      `).run(name, username, hashedPassword, role, email, phone, is_active !== undefined ? (is_active ? 1 : 0) : 1, req.params.id);
    } else {
      db.prepare(`
        UPDATE users 
        SET name=?, username=?, role=?, email=?, phone=?, is_active=?, updated_at=CURRENT_TIMESTAMP
        WHERE id=?
      `).run(name, username, role, email, phone, is_active !== undefined ? (is_active ? 1 : 0) : 1, req.params.id);
    }

    const user = db.prepare(`
      SELECT id, name, username, role, email, phone, is_active, created_at, updated_at 
      FROM users WHERE id = ?
    `).get(req.params.id);

    res.json({ success: true, message: 'User updated successfully', data: user });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const deleteUser = (req, res) => {
  try {
    const db = getDb();
    // Don't delete the last admin
    if (req.params.id == req.user.id) {
      return res.status(400).json({ success: false, message: 'Cannot delete your own account' });
    }

    db.prepare('UPDATE users SET is_active = 0, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(req.params.id);
    res.json({ success: true, message: 'User deactivated successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { getAllUsers, createUser, updateUser, deleteUser };
