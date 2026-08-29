const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, 'pharmacy.db');
const db = new Database(DB_PATH);

console.log('Connecting to database at:', DB_PATH);

// 1. Ensure columns exist
try {
  db.exec("ALTER TABLE medicines ADD COLUMN how_it_works_en TEXT");
  console.log('Added column how_it_works_en');
} catch (e) {
  if (e.message.includes('duplicate column name')) {
    console.log('Column how_it_works_en already exists');
  } else {
    console.error('Error adding column how_it_works_en:', e.message);
  }
}

try {
  db.exec("ALTER TABLE medicines ADD COLUMN how_it_works_ur TEXT");
  console.log('Added column how_it_works_ur');
} catch (e) {
  if (e.message.includes('duplicate column name')) {
    console.log('Column how_it_works_ur already exists');
  } else {
    console.error('Error adding column how_it_works_ur:', e.message);
  }
}

// 2. Fetch categories map
const categories = db.prepare('SELECT id, name FROM categories').all();
const categoryMap = {};
categories.forEach(c => {
  categoryMap[c.name.toLowerCase()] = c.id;
});

// Helper to get category ID
function getCategoryId(name) {
  const normalized = name.toLowerCase();
  if (categoryMap[normalized]) return categoryMap[normalized];
  // fallback map
  if (normalized.includes('pain') || normalized.includes('analgesic')) return categoryMap['analgesics'] || 1;
  if (normalized.includes('acid') || normalized.includes('antacid')) return categoryMap['antacids'] || 1;
  if (normalized.includes('antibiotic')) return categoryMap['antibiotics'] || 1;
  if (normalized.includes('diabetes') || normalized.includes('diabetic')) return categoryMap['antidiabetics'] || 1;
  if (normalized.includes('heart') || normalized.includes('cardio') || normalized.includes('cholesterol') || normalized.includes('blood pressure')) return categoryMap['cardiovascular'] || 1;
  return categoryMap['general'] || 1;
}

// 3. Define the medicines to add
const medicinesData = [
  {
    name: 'Panadol 500mg',
    generic_name: 'Paracetamol 500mg',
    category: 'Analgesics',
    manufacturer: 'GSK Pakistan',
    unit: 'Tablet',
    pack_size: 100,
    barcode: '8901234567890',
    rack_location: 'Rack A-01',
    description: 'Popular brands: Panadol, Calpol, Paraplus. Used for pain relief and reducing fever.',
    how_it_works_en: 'Reduces fever and relieves pain by blocking pain signals in the brain and nervous system.',
    how_it_works_ur: 'یہ دماغ اور اعصابی نظام میں درد کے سگنلز کو روک کر بخار اور درد کو کم کرتا ہے۔',
    sale_price: 3.0, // 300 per box of 100
    purchase_price: 2.5,
    mrp: 3.0
  },
  {
    name: 'Brufen 400mg',
    generic_name: 'Ibuprofen 400mg',
    category: 'Analgesics',
    manufacturer: 'Abbott Laboratories',
    unit: 'Tablet',
    pack_size: 30,
    barcode: '8901234567891',
    rack_location: 'Rack A-02',
    description: 'Popular brands: Brufen. Anti-inflammatory drug used to treat pain, fever, and inflammation.',
    how_it_works_en: 'Reduces hormones that cause pain and inflammation in the body by inhibiting COX enzymes.',
    how_it_works_ur: 'یہ جسم میں درد اور سوزش کا سبب بننے والے ہارمونز کو کاکس (COX) انزائمز کو روک کر کم کرتا ہے۔',
    sale_price: 3.6, // 110 per box of 30
    purchase_price: 3.0,
    mrp: 3.6
  },
  {
    name: 'Risek 20mg',
    generic_name: 'Omeprazole 20mg',
    category: 'Antacids',
    manufacturer: 'Getz Pharma',
    unit: 'Capsule',
    pack_size: 14,
    barcode: '8901234567892',
    rack_location: 'Rack B-01',
    description: 'Popular brands: Risek, Omep, Omez. Proton pump inhibitor for treating acidity and ulcers.',
    how_it_works_en: 'Decreases the amount of acid produced in the stomach by blocking the proton pump system.',
    how_it_works_ur: 'یہ معدے میں تیزابیت پیدا کرنے والے پروٹون پمپ سسٹم کو بلاک کر کے تیزاب کی مقدار کو کم کرتا ہے۔',
    sale_price: 30.0, // 420 per box of 14
    purchase_price: 25.0,
    mrp: 30.0
  },
  {
    name: 'Nexium 40mg',
    generic_name: 'Esomeprazole 40mg',
    category: 'Antacids',
    manufacturer: 'AstraZeneca / Getz',
    unit: 'Capsule',
    pack_size: 14,
    barcode: '8901234567893',
    rack_location: 'Rack B-02',
    description: 'Popular brands: Nexium, Esorez, Eso. Used for treating GERD, acidity and stomach ulcers.',
    how_it_works_en: 'Works by shutting down acid-producing pumps in the stomach to allow acid reflux and ulcers to heal.',
    how_it_works_ur: 'یہ معدے میں تیزاب بنانے والے پمپس کو عارضی طور پر بند کر کے کام کرتا ہے تاکہ تیزابیت اور السر ٹھیک ہو سکیں۔',
    sale_price: 45.0, // 630 per box of 14
    purchase_price: 38.0,
    mrp: 45.0
  },
  {
    name: 'Augmentin 1g',
    generic_name: 'Amoxicillin + Clavulanic Acid 1g',
    category: 'Antibiotics',
    manufacturer: 'GSK Pakistan',
    unit: 'Tablet',
    pack_size: 12,
    barcode: '8901234567894',
    rack_location: 'Rack C-01',
    description: 'Popular brands: Augmentin, Calamox. Combination antibiotic used to treat bacterial infections.',
    how_it_works_en: 'Amoxicillin stops bacterial growth while Clavulanic Acid prevents bacteria from destroying the Amoxicillin.',
    how_it_works_ur: 'اموکسیلن بیکٹیریا کی افزائش کو روکتی ہے جبکہ کلیوولینک ایسڈ بیکٹیریا کو اموکسیلن کو تباہ کرنے سے روکتا ہے۔',
    sale_price: 45.0, // 540 per box of 12
    purchase_price: 38.0,
    mrp: 45.0
  },
  {
    name: 'Novidat 500mg',
    generic_name: 'Ciprofloxacin 500mg',
    category: 'Antibiotics',
    manufacturer: 'Sami Pharmaceuticals',
    unit: 'Tablet',
    pack_size: 10,
    barcode: '8901234567895',
    rack_location: 'Rack C-02',
    description: 'Popular brands: Novidat, Ciproxin, Vorcin. Used for urinary, respiratory and skin bacterial infections.',
    how_it_works_en: 'Kills bacteria by preventing them from reproducing and repairing their DNA.',
    how_it_works_ur: 'یہ بیکٹیریا کو ان کے ڈی این اے کی نقول بنانے اور مرمت کرنے سے روک کر انہیں ختم کرتا ہے۔',
    sale_price: 38.0, // 380 per box of 10
    purchase_price: 32.0,
    mrp: 38.0
  },
  {
    name: 'Zetro 500mg',
    generic_name: 'Azithromycin 500mg',
    category: 'Antibiotics',
    manufacturer: 'Getz Pharma',
    unit: 'Capsule',
    pack_size: 10,
    barcode: '8901234567896',
    rack_location: 'Rack C-03',
    description: 'Popular brands: Zetro, Azomax. Macrolide antibiotic for throat, lung and ear infections.',
    how_it_works_en: 'Stops bacterial growth by preventing them from synthesizing essential proteins.',
    how_it_works_ur: 'یہ بیکٹیریا کو اپنی نشوونما کے لیے ضروری پروٹین بنانے سے روک کر ان کی افزائش کو بند کرتا ہے۔',
    sale_price: 48.0, // 480 per box of 10
    purchase_price: 40.0,
    mrp: 48.0
  },
  {
    name: 'Norvasc 5mg',
    generic_name: 'Amlodipine Besylate 5mg',
    category: 'Cardiovascular',
    manufacturer: 'Pfizer Pakistan',
    unit: 'Tablet',
    pack_size: 30,
    barcode: '8901234567897',
    rack_location: 'Rack D-01',
    description: 'Popular brands: Norvasc, Amcard. Calcium channel blocker to lower high blood pressure.',
    how_it_works_en: 'Relaxes blood vessels by blocking calcium entry into heart and vessel muscle cells, improving blood flow.',
    how_it_works_ur: 'یہ دل اور خون کی نالیوں کے خلیات میں کیلشیم کے داخلے کو روک کر نالیوں کو نرم کرتا ہے جس سے بلڈ پریشر کم ہوتا ہے۔',
    sale_price: 12.0, // 360 per box of 30
    purchase_price: 10.0,
    mrp: 12.0
  },
  {
    name: 'Glucophage 500mg',
    generic_name: 'Metformin HCl 500mg',
    category: 'Antidiabetics',
    manufacturer: 'Merck Serono',
    unit: 'Tablet',
    pack_size: 50,
    barcode: '8901234567898',
    rack_location: 'Rack E-01',
    description: 'Popular brands: Glucophage, Metodine. Biguanide anti-diabetic for controlling blood glucose.',
    how_it_works_en: 'Improves body sensitivity to insulin, reduces glucose absorption from diet and glucose production by the liver.',
    how_it_works_ur: 'یہ انسولین کے لیے جسم کی حساسیت کو بڑھاتا ہے اور جگر میں گلوکوز بننے اور خوراک سے گلوکوز جذب ہونے کو کم کرتا ہے۔',
    sale_price: 5.0, // 250 per box of 50
    purchase_price: 4.2,
    mrp: 5.0
  },
  {
    name: 'Lipiget 20mg',
    generic_name: 'Atorvastatin 20mg',
    category: 'Cardiovascular',
    manufacturer: 'Getz Pharma',
    unit: 'Tablet',
    pack_size: 30,
    barcode: '8901234567899',
    rack_location: 'Rack D-02',
    description: 'Popular brands: Lipiget, Lipitor. Statin medication to manage cholesterol and reduce cardiovascular risks.',
    how_it_works_en: 'Blocks the HMG-CoA reductase enzyme in the liver that is responsible for producing LDL (bad) cholesterol.',
    how_it_works_ur: 'یہ جگر میں اس انزائم کو بلاک کرتا ہے جو کولیسٹرول (LDL) بنانے کا ذمہ دار ہوتا ہے، جس سے خراب کولیسٹرول کم ہوتا ہے۔',
    sale_price: 18.0, // 540 per box of 30
    purchase_price: 15.0,
    mrp: 18.0
  }
];

// Transaction to insert medicines and their batches
const insertTransaction = db.transaction(() => {
  const insertMedStmt = db.prepare(`
    INSERT INTO medicines (name, generic_name, category_id, manufacturer, unit, pack_size, barcode, rack_location, description, how_it_works_en, how_it_works_ur)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertBatchStmt = db.prepare(`
    INSERT INTO medicine_batches (medicine_id, batch_number, expiry_date, quantity, purchase_price, sale_price, mrp, low_stock_alert)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const checkMedStmt = db.prepare('SELECT id FROM medicines WHERE barcode = ?');

  const expiryDate = new Date();
  expiryDate.setFullYear(expiryDate.getFullYear() + 2); // Expiry date 2 years in the future
  const expiryStr = expiryDate.toISOString().split('T')[0];

  for (const item of medicinesData) {
    const existing = checkMedStmt.get(item.barcode);
    let medId;

    if (existing) {
      console.log(`Medicine with barcode ${item.barcode} already exists (ID: ${existing.id}). Updating...`);
      medId = existing.id;
      db.prepare(`
        UPDATE medicines 
        SET name = ?, generic_name = ?, category_id = ?, manufacturer = ?, unit = ?, pack_size = ?, rack_location = ?, description = ?, how_it_works_en = ?, how_it_works_ur = ?, is_active = 1
        WHERE id = ?
      `).run(item.name, item.generic_name, getCategoryId(item.category), item.manufacturer, item.unit, item.pack_size, item.rack_location, item.description, item.how_it_works_en, item.how_it_works_ur, medId);
    } else {
      const res = insertMedStmt.run(
        item.name,
        item.generic_name,
        getCategoryId(item.category),
        item.manufacturer,
        item.unit,
        item.pack_size,
        item.barcode,
        item.rack_location,
        item.description,
        item.how_it_works_en,
        item.how_it_works_ur
      );
      medId = res.lastInsertRowid;
      console.log(`Inserted new medicine: ${item.name} (ID: ${medId})`);
    }

    // Always insert/ensure a batch has stock for testing
    const batchCount = db.prepare('SELECT COUNT(*) as cnt FROM medicine_batches WHERE medicine_id = ?').get(medId);
    if (batchCount.cnt === 0) {
      insertBatchStmt.run(
        medId,
        'B' + Math.floor(1000 + Math.random() * 9000), // Random batch number
        expiryStr,
        item.pack_size * 5, // 5 packs
        item.purchase_price,
        item.sale_price,
        item.mrp,
        10
      );
      console.log(`Added initial batch with stock for ${item.name}`);
    }
  }
});

try {
  insertTransaction();
  console.log('🎉 Successfully seeded medicines database with help descriptions!');
} catch (e) {
  console.error('Failed to seed medicines database:', e);
} finally {
  db.close();
}
