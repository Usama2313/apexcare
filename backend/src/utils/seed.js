const { getDb, initializeDatabase } = require('../config/database');

function seedDatabase() {
  initializeDatabase();
  const db = getDb();

  console.log('🌱 Seeding database with realistic pharmacy data...');

  // Check if medicines already seeded
  const medCount = db.prepare('SELECT COUNT(*) as count FROM medicines').get();
  if (medCount.count > 0) {
    console.log('Database already has medicines. Skipping seed.');
    return;
  }

  // Categories map
  const categories = db.prepare('SELECT id, name FROM categories').all();
  const catMap = {};
  categories.forEach(c => { catMap[c.name] = c.id; });

  const medicinesData = [
    { name: 'Panadol 500mg', generic: 'Paracetamol', cat: 'Analgesics', mfr: 'GSK Pakistan', unit: 'Tablet', pack: 200, barcode: '896400010011', rack: 'A-01', price_buy: 1.8, price_sell: 2.5, qty: 350, expiry: '2026-11-30' },
    { name: 'Panadol Extra', generic: 'Paracetamol + Caffeine', cat: 'Analgesics', mfr: 'GSK Pakistan', unit: 'Tablet', pack: 100, barcode: '896400010028', rack: 'A-01', price_buy: 3.2, price_sell: 4.5, qty: 180, expiry: '2026-10-15' },
    { name: 'Panadol CF', generic: 'Paracetamol + Pseudoephedrine', cat: 'Cough & Cold', mfr: 'GSK Pakistan', unit: 'Tablet', pack: 100, barcode: '896400010035', rack: 'A-02', price_buy: 4.0, price_sell: 5.5, qty: 95, expiry: '2026-09-20' },
    { name: 'Augmentin 625mg', generic: 'Co-Amoxiclav', cat: 'Antibiotics', mfr: 'GSK Pakistan', unit: 'Tablet', pack: 10, barcode: '896400020010', rack: 'B-01', price_buy: 28.0, price_sell: 36.0, qty: 45, expiry: '2026-08-30' },
    { name: 'Augmentin 1g', generic: 'Co-Amoxiclav', cat: 'Antibiotics', mfr: 'GSK Pakistan', unit: 'Tablet', pack: 14, barcode: '896400020027', rack: 'B-01', price_buy: 48.0, price_sell: 62.0, qty: 30, expiry: '2026-12-15' },
    { name: 'Augmentin Syrup 156mg', generic: 'Co-Amoxiclav', cat: 'Antibiotics', mfr: 'GSK Pakistan', unit: 'Bottle', pack: 1, barcode: '896400020034', rack: 'B-02', price_buy: 190.0, price_sell: 240.0, qty: 22, expiry: '2026-07-10' },
    { name: 'Brufen 400mg', generic: 'Ibuprofen', cat: 'Analgesics', mfr: 'Abbott Laboratories', unit: 'Tablet', pack: 300, barcode: '896400030019', rack: 'A-03', price_buy: 2.2, price_sell: 3.2, qty: 260, expiry: '2027-01-20' },
    { name: 'Brufen DS Syrup', generic: 'Ibuprofen', cat: 'Analgesics', mfr: 'Abbott Laboratories', unit: 'Bottle', pack: 1, barcode: '896400030026', rack: 'A-03', price_buy: 85.0, price_sell: 110.0, qty: 40, expiry: '2026-09-05' },
    { name: 'Risek 20mg', generic: 'Omeprazole', cat: 'Antacids', mfr: 'Getz Pharma', unit: 'Capsule', pack: 14, barcode: '896400040018', rack: 'C-01', price_buy: 18.0, price_sell: 24.5, qty: 70, expiry: '2026-12-31' },
    { name: 'Risek 40mg', generic: 'Omeprazole', cat: 'Antacids', mfr: 'Getz Pharma', unit: 'Capsule', pack: 14, barcode: '896400040025', rack: 'C-01', price_buy: 32.0, price_sell: 42.0, qty: 50, expiry: '2027-03-15' },
    { name: 'Risek Insta Sachet 20mg', generic: 'Omeprazole + Sod. Bicarb', cat: 'Antacids', mfr: 'Getz Pharma', unit: 'Sachet', pack: 10, barcode: '896400040032', rack: 'C-02', price_buy: 40.0, price_sell: 52.0, qty: 35, expiry: '2026-11-20' },
    { name: 'Arinac Forte', generic: 'Ibuprofen + Pseudoephedrine', cat: 'Cough & Cold', mfr: 'Abbott Laboratories', unit: 'Tablet', pack: 100, barcode: '896400050017', rack: 'A-04', price_buy: 6.5, price_sell: 8.8, qty: 120, expiry: '2026-10-10' },
    { name: 'Disprin 300mg', generic: 'Aspirin', cat: 'Analgesics', mfr: 'Reckitt Benckiser', unit: 'Tablet', pack: 100, barcode: '896400060016', rack: 'A-05', price_buy: 1.5, price_sell: 2.2, qty: 300, expiry: '2027-04-10' },
    { name: 'Flagyl 400mg', generic: 'Metronidazole', cat: 'Antibiotics', mfr: 'Sanofi-Aventis', unit: 'Tablet', pack: 200, barcode: '896400070015', rack: 'B-03', price_buy: 2.8, price_sell: 3.9, qty: 210, expiry: '2026-11-15' },
    { name: 'Softin 10mg', generic: 'Loratadine', cat: 'Antihistamines', mfr: 'Highnoon Laboratories', unit: 'Tablet', pack: 10, barcode: '896400080014', rack: 'D-01', price_buy: 12.0, price_sell: 17.5, qty: 60, expiry: '2027-02-28' },
    { name: 'Gravinate 50mg', generic: 'Dimenhydrinate', cat: 'Antacids', mfr: 'Searle Pakistan', unit: 'Tablet', pack: 100, barcode: '896400090013', rack: 'C-03', price_buy: 2.0, price_sell: 3.0, qty: 140, expiry: '2026-08-15' },
    { name: 'Ponstan 500mg', generic: 'Mefenamic Acid', cat: 'Analgesics', mfr: 'Pfizer Pakistan', unit: 'Tablet', pack: 100, barcode: '896400100019', rack: 'A-06', price_buy: 4.5, price_sell: 6.2, qty: 180, expiry: '2026-12-05' },
    { name: 'Glucophage 500mg', generic: 'Metformin HCl', cat: 'Antidiabetics', mfr: 'Martin Dow', unit: 'Tablet', pack: 50, barcode: '896400110018', rack: 'E-01', price_buy: 5.0, price_sell: 7.2, qty: 110, expiry: '2027-05-15' },
    { name: 'Getryl 2mg', generic: 'Glimepiride', cat: 'Antidiabetics', mfr: 'Getz Pharma', unit: 'Tablet', pack: 30, barcode: '896400120017', rack: 'E-02', price_buy: 8.5, price_sell: 12.0, qty: 85, expiry: '2026-10-25' },
    { name: 'Lipiget 20mg', generic: 'Atorvastatin', cat: 'Cardiovascular', mfr: 'Getz Pharma', unit: 'Tablet', pack: 10, barcode: '896400130016', rack: 'E-03', price_buy: 24.0, price_sell: 32.0, qty: 65, expiry: '2026-11-18' },
    { name: 'Surbex Z', generic: 'Multivitamin + Zinc', cat: 'Vitamins & Supplements', mfr: 'Abbott Laboratories', unit: 'Tablet', pack: 30, barcode: '896400140015', rack: 'F-01', price_buy: 11.5, price_sell: 16.0, qty: 90, expiry: '2026-09-30' },
    { name: 'CAC 1000 Plus', generic: 'Calcium + Vit C', cat: 'Vitamins & Supplements', mfr: 'GSK Pakistan', unit: 'Tube', pack: 10, barcode: '896400150014', rack: 'F-02', price_buy: 210.0, price_sell: 265.0, qty: 40, expiry: '2026-07-25' },
    { name: 'Polyfax Skin Ointment', generic: 'Polymyxin B + Bacitracin', cat: 'Dermatology', mfr: 'GSK Pakistan', unit: 'Tube', pack: 1, barcode: '896400160013', rack: 'G-01', price_buy: 65.0, price_sell: 85.0, qty: 50, expiry: '2026-12-10' },
    { name: 'Betnovate N Cream', generic: 'Betamethasone + Neomycin', cat: 'Dermatology', mfr: 'GSK Pakistan', unit: 'Tube', pack: 1, barcode: '896400170012', rack: 'G-02', price_buy: 72.0, price_sell: 95.0, qty: 45, expiry: '2026-10-30' },
    { name: 'Tobrex Eye Drops', generic: 'Tobramycin', cat: 'Eye & Ear Drops', mfr: 'Novartis', unit: 'Bottle', pack: 1, barcode: '896400180011', rack: 'G-03', price_buy: 140.0, price_sell: 180.0, qty: 25, expiry: '2026-08-20' },
    // Low stock items intentionally seeded
    { name: 'Amoxil 250mg Cap', generic: 'Amoxicillin', cat: 'Antibiotics', mfr: 'GSK Pakistan', unit: 'Capsule', pack: 100, barcode: '896400190010', rack: 'B-04', price_buy: 4.0, price_sell: 5.5, qty: 6, expiry: '2026-09-12' },
    { name: 'Kestine 10mg', generic: 'Ebastine', cat: 'Antihistamines', mfr: 'PharmEvo', unit: 'Tablet', pack: 10, barcode: '896400200016', rack: 'D-02', price_buy: 16.0, price_sell: 22.0, qty: 4, expiry: '2026-11-05' },
    // Expiring soon batch items
    { name: 'Ventolin Inhaler', generic: 'Salbutamol', cat: 'Cough & Cold', mfr: 'GSK Pakistan', unit: 'Piece', pack: 1, barcode: '896400210015', rack: 'A-07', price_buy: 280.0, price_sell: 340.0, qty: 15, expiry: '2026-09-15' }
  ];

  const insertMed = db.prepare(`
    INSERT INTO medicines (name, generic_name, category_id, manufacturer, unit, pack_size, barcode, rack_location)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertBatch = db.prepare(`
    INSERT INTO medicine_batches (medicine_id, batch_number, expiry_date, quantity, purchase_price, sale_price, mrp, low_stock_alert)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  let batchNumCounter = 1001;

  medicinesData.forEach(m => {
    const catId = catMap[m.cat] || 1;
    const medResult = insertMed.run(m.name, m.generic, catId, m.mfr, m.unit, m.pack, m.barcode, m.rack);
    const medId = medResult.lastInsertRowid;

    insertBatch.run(
      medId,
      `B-${batchNumCounter++}`,
      m.expiry,
      m.qty,
      m.price_buy,
      m.price_sell,
      m.price_sell * 1.05,
      10
    );
  });

  // Seed some initial sales transactions
  const sampleSales = [
    {
      inv: 'INV-20260824-0001',
      cust: 'Walk-in Customer',
      total: 350,
      net: 350,
      paid: 500,
      change: 150,
      items: [
        { med_id: 1, batch_id: 1, name: 'Panadol 500mg', batch: 'B-1001', qty: 20, price: 2.5, total: 50 },
        { med_id: 4, batch_id: 4, name: 'Augmentin 625mg', batch: 'B-1004', qty: 5, price: 36.0, total: 180 },
        { med_id: 9, batch_id: 9, name: 'Risek 20mg', batch: 'B-1009', qty: 4, price: 24.5, total: 98 },
        { med_id: 13, batch_id: 13, name: 'Disprin 300mg', batch: 'B-1013', qty: 10, price: 2.2, total: 22 }
      ]
    },
    {
      inv: 'INV-20260824-0002',
      cust: 'Ahmad Family',
      total: 820,
      net: 800,
      paid: 800,
      change: 0,
      discount: 20,
      items: [
        { med_id: 21, batch_id: 21, name: 'Surbex Z', batch: 'B-1021', qty: 30, price: 16.0, total: 480 },
        { med_id: 22, batch_id: 22, name: 'CAC 1000 Plus', batch: 'B-1022', qty: 1, price: 265.0, total: 265 },
        { med_id: 7, batch_id: 7, name: 'Brufen 400mg', batch: 'B-1007', qty: 25, price: 3.2, total: 80 }
      ]
    }
  ];

  const insertSale = db.prepare(`
    INSERT INTO sales (invoice_number, customer_id, customer_name, total_amount, discount_amount, net_amount, paid_amount, change_amount, payment_method, payment_status, user_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'cash', 'paid', 1)
  `);
  const insertSaleItem = db.prepare(`
    INSERT INTO sale_items (sale_id, medicine_id, batch_id, medicine_name, batch_number, quantity, sale_price, discount_percent, total_amount)
    VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)
  `);

  sampleSales.forEach(s => {
    const res = insertSale.run(s.inv, s.cust === 'Ahmad Family' ? 2 : 1, s.cust, s.total, s.discount || 0, s.net, s.paid, s.change);
    const saleId = res.lastInsertRowid;
    s.items.forEach(it => {
      insertSaleItem.run(saleId, it.med_id, it.batch_id, it.name, it.batch, it.qty, it.price, it.total);
    });
  });

  console.log(`✅ Seeded ${medicinesData.length} medicines, batches, categories, and initial POS sales!`);
}

if (require.main === module) {
  seedDatabase();
}

module.exports = { seedDatabase };
