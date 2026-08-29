const Database = require('better-sqlite3');
const path = require('path');
const bcrypt = require('bcryptjs');

const DB_PATH = path.join(__dirname, '../../pharmacy.db');

let db;

function getDb() {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
  }
  return db;
}

function initializeDatabase() {
  const database = getDb();

  // Settings table
  database.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      key TEXT UNIQUE NOT NULL,
      value TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Users table
  database.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'cashier' CHECK(role IN ('admin', 'pharmacist', 'cashier')),
      email TEXT,
      phone TEXT,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Categories table
  database.exec(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      description TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Suppliers table
  database.exec(`
    CREATE TABLE IF NOT EXISTS suppliers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      contact_person TEXT,
      phone TEXT,
      email TEXT,
      address TEXT,
      city TEXT,
      balance REAL DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Customers table
  database.exec(`
    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT,
      email TEXT,
      address TEXT,
      city TEXT,
      credit_limit REAL DEFAULT 0,
      balance REAL DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Medicines table
  database.exec(`
    CREATE TABLE IF NOT EXISTS medicines (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      generic_name TEXT,
      category_id INTEGER,
      manufacturer TEXT,
      unit TEXT DEFAULT 'strip',
      pack_size INTEGER DEFAULT 1,
      barcode TEXT UNIQUE,
      rack_location TEXT,
      description TEXT,
      how_it_works_en TEXT,
      how_it_works_ur TEXT,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (category_id) REFERENCES categories(id)
    )
  `);

  // Medicine batches (inventory)
  database.exec(`
    CREATE TABLE IF NOT EXISTS medicine_batches (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      medicine_id INTEGER NOT NULL,
      batch_number TEXT NOT NULL,
      expiry_date DATE NOT NULL,
      quantity INTEGER DEFAULT 0,
      purchase_price REAL NOT NULL,
      sale_price REAL NOT NULL,
      mrp REAL,
      low_stock_alert INTEGER DEFAULT 10,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (medicine_id) REFERENCES medicines(id)
    )
  `);

  // Purchases table
  database.exec(`
    CREATE TABLE IF NOT EXISTS purchases (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoice_number TEXT UNIQUE NOT NULL,
      supplier_id INTEGER,
      total_amount REAL NOT NULL,
      discount_amount REAL DEFAULT 0,
      tax_amount REAL DEFAULT 0,
      net_amount REAL NOT NULL,
      paid_amount REAL DEFAULT 0,
      payment_status TEXT DEFAULT 'pending' CHECK(payment_status IN ('pending', 'partial', 'paid')),
      payment_method TEXT DEFAULT 'cash',
      notes TEXT,
      user_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (supplier_id) REFERENCES suppliers(id),
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `);

  // Purchase items
  database.exec(`
    CREATE TABLE IF NOT EXISTS purchase_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      purchase_id INTEGER NOT NULL,
      medicine_id INTEGER NOT NULL,
      batch_number TEXT NOT NULL,
      expiry_date DATE NOT NULL,
      quantity INTEGER NOT NULL,
      purchase_price REAL NOT NULL,
      sale_price REAL NOT NULL,
      mrp REAL,
      total_amount REAL NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (purchase_id) REFERENCES purchases(id),
      FOREIGN KEY (medicine_id) REFERENCES medicines(id)
    )
  `);

  // Sales table
  database.exec(`
    CREATE TABLE IF NOT EXISTS sales (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoice_number TEXT UNIQUE NOT NULL,
      customer_id INTEGER,
      customer_name TEXT,
      total_amount REAL NOT NULL,
      discount_amount REAL DEFAULT 0,
      tax_amount REAL DEFAULT 0,
      net_amount REAL NOT NULL,
      paid_amount REAL DEFAULT 0,
      change_amount REAL DEFAULT 0,
      payment_method TEXT DEFAULT 'cash',
      payment_status TEXT DEFAULT 'paid' CHECK(payment_status IN ('paid', 'partial', 'credit')),
      notes TEXT,
      user_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (customer_id) REFERENCES customers(id),
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `);

  // Sale items
  database.exec(`
    CREATE TABLE IF NOT EXISTS sale_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sale_id INTEGER NOT NULL,
      medicine_id INTEGER NOT NULL,
      batch_id INTEGER,
      medicine_name TEXT NOT NULL,
      batch_number TEXT,
      quantity INTEGER NOT NULL,
      sale_price REAL NOT NULL,
      discount_percent REAL DEFAULT 0,
      total_amount REAL NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (sale_id) REFERENCES sales(id),
      FOREIGN KEY (medicine_id) REFERENCES medicines(id),
      FOREIGN KEY (batch_id) REFERENCES medicine_batches(id)
    )
  `);

  // Stock adjustments log
  database.exec(`
    CREATE TABLE IF NOT EXISTS stock_adjustments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      medicine_id INTEGER NOT NULL,
      batch_id INTEGER,
      adjustment_type TEXT NOT NULL CHECK(adjustment_type IN ('increase', 'decrease', 'damage', 'return', 'opening')),
      quantity INTEGER NOT NULL,
      reason TEXT,
      user_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (medicine_id) REFERENCES medicines(id),
      FOREIGN KEY (batch_id) REFERENCES medicine_batches(id),
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `);

  // Initialize default data
  initDefaultData(database);

    console.log('✅ Database initialized successfully');
    return database;
}

function initDefaultData(database) {
  // Default admin user
  const adminExists = database.prepare('SELECT id FROM users WHERE username = ?').get('admin');
  if (!adminExists) {
    const hashedPassword = bcrypt.hashSync('admin123', 10);
    database.prepare(`
      INSERT INTO users (name, username, password, role, email, phone)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run('Administrator', 'admin', hashedPassword, 'admin', 'admin@pharmacy.com', '0300-0000000');

    const pharmacistPass = bcrypt.hashSync('pharma123', 10);
    database.prepare(`
      INSERT INTO users (name, username, password, role, email)
      VALUES (?, ?, ?, ?, ?)
    `).run('Dr. Ahmed Khan', 'pharmacist', pharmacistPass, 'pharmacist', 'pharmacist@pharmacy.com');

    const cashierPass = bcrypt.hashSync('cash123', 10);
    database.prepare(`
      INSERT INTO users (name, username, password, role, email)
      VALUES (?, ?, ?, ?, ?)
    `).run('Ali Hassan', 'cashier', cashierPass, 'cashier', 'cashier@pharmacy.com');
  }

  // Default categories
  const catCount = database.prepare('SELECT COUNT(*) as cnt FROM categories').get();
  if (catCount.cnt === 0) {
    const categories = [
      ['Antibiotics', 'Medicines that fight bacterial infections'],
      ['Analgesics', 'Pain relief medicines'],
      ['Antacids', 'Medicines for acidity and stomach issues'],
      ['Antihistamines', 'Allergy medicines'],
      ['Vitamins & Supplements', 'Nutritional supplements'],
      ['Antidiabetics', 'Medicines for diabetes management'],
      ['Cardiovascular', 'Heart and blood pressure medicines'],
      ['Cough & Cold', 'Medicines for respiratory ailments'],
      ['Dermatology', 'Skin care medicines'],
      ['Eye & Ear Drops', 'Ophthalmic and otic preparations'],
    ];
    const insertCat = database.prepare('INSERT INTO categories (name, description) VALUES (?, ?)');
    categories.forEach(([name, desc]) => insertCat.run(name, desc));
  }

  // Default settings
  const settingsCount = database.prepare('SELECT COUNT(*) as cnt FROM settings').get();
  if (settingsCount.cnt === 0) {
    const defaultSettings = [
      ['store_name', 'Abuzar Medical Store'],
      ['store_address', 'Main Bazaar, Lahore, Pakistan'],
      ['store_phone', '0300-1234567'],
      ['store_email', 'info@abuzarpharmacy.com'],
      ['currency', 'Rs.'],
      ['tax_rate', '0'],
      ['low_stock_threshold', '10'],
      ['expiry_alert_days', '90'],
      ['receipt_footer', 'Thank you for shopping with us!'],
      ['invoice_prefix_sale', 'S'],
      ['invoice_prefix_purchase', 'P'],
    ];
    const insertSetting = database.prepare('INSERT INTO settings (key, value) VALUES (?, ?)');
    defaultSettings.forEach(([key, value]) => insertSetting.run(key, value));
  }

  // Default supplier
  const supCount = database.prepare('SELECT COUNT(*) as cnt FROM suppliers').get();
  if (supCount.cnt === 0) {
    database.prepare(`
      INSERT INTO suppliers (name, contact_person, phone, email, address, city)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run('Medi-Pharma Distributors', 'Mr. Khalid', '0321-5555555', 'medipharma@gmail.com', 'Industrial Area, Karachi', 'Karachi');
    database.prepare(`
      INSERT INTO suppliers (name, contact_person, phone, email, address, city)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run('Pakistan Pharma Wholesale', 'Mr. Tariq', '0333-7777777', 'ppw@pharma.pk', 'Hafeez Centre, Lahore', 'Lahore');
  }

  // Default customer
  const custCount = database.prepare('SELECT COUNT(*) as cnt FROM customers').get();
  if (custCount.cnt === 0) {
    database.prepare(`
      INSERT INTO customers (name, phone, address, city, credit_limit)
      VALUES (?, ?, ?, ?, ?)
    `).run('Walk-in Customer', '0000-0000000', '', '', 0);
    database.prepare(`
      INSERT INTO customers (name, phone, email, address, city, credit_limit)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run('Ahmad Family', '0312-1234567', 'ahmad@gmail.com', 'Street 4, Gulberg', 'Lahore', 5000);
  }
}

module.exports = { getDb, initializeDatabase };
