const { getDb } = require('../config/database');

const getAllSettings = (req, res) => {
  try {
    const db = getDb();
    const rows = db.prepare('SELECT key, value FROM settings').all();
    const settings = {};
    rows.forEach(r => {
      settings[r.key] = r.value;
    });
    res.json({ success: true, data: settings });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const updateSettings = (req, res) => {
  try {
    const db = getDb();
    const settings = req.body;

    const upsertStmt = db.prepare(`
      INSERT INTO settings (key, value, updated_at) 
      VALUES (?, ?, CURRENT_TIMESTAMP)
      ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP
    `);

    const updateTx = db.transaction(() => {
      for (const [key, value] of Object.entries(settings)) {
        upsertStmt.run(key, String(value));
      }
    });

    updateTx();

    const rows = db.prepare('SELECT key, value FROM settings').all();
    const updated = {};
    rows.forEach(r => {
      updated[r.key] = r.value;
    });

    res.json({ success: true, message: 'Settings saved successfully', data: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const uploadLogo = (req, res) => {
  try {
    const db = getDb();
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No logo file uploaded' });
    }
    // Build public URL path
    const logoUrl = `/uploads/${req.file.filename}`;
    // Upsert into settings table
    const upsert = db.prepare(`
      INSERT INTO settings (key, value, updated_at)
      VALUES (?, ?, CURRENT_TIMESTAMP)
      ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP
    `);
    upsert.run('store_logo_url', logoUrl);
    // Return updated settings (optional)
    const rows = db.prepare('SELECT key, value FROM settings').all();
    const settings = {};
    rows.forEach(r => { settings[r.key] = r.value; });
    res.json({ success: true, message: 'Logo uploaded successfully', data: settings });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { getAllSettings, updateSettings, uploadLogo };
