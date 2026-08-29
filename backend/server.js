const fs = require('fs');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');

const { initializeDatabase } = require('./src/config/database');
const errorHandler = require('./src/middleware/errorHandler');

// Routes
const authRoutes = require('./src/routes/auth');
const medicineRoutes = require('./src/routes/medicines');
const inventoryRoutes = require('./src/routes/inventory');
const salesRoutes = require('./src/routes/sales');
const purchaseRoutes = require('./src/routes/purchases');
const supplierRoutes = require('./src/routes/suppliers');
const customerRoutes = require('./src/routes/customers');
const reportRoutes = require('./src/routes/reports');
const userRoutes = require('./src/routes/users');
const settingRoutes = require('./src/routes/settings');

const app = express();
const PORT = process.env.PORT || 5000;

// Initialize Database
initializeDatabase();

// Middleware
app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:3000'],
  credentials: true
}));
app.use(morgan('dev'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, 'public', 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

app.use('/uploads', express.static(uploadsDir));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/medicines', medicineRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/sales', salesRoutes);
app.use('/api/purchases', purchaseRoutes);
app.use('/api/suppliers', supplierRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/users', userRoutes);
app.use('/api/settings', settingRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Pharmacy API is running', timestamp: new Date().toISOString() });
});

// Error Handler
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`\n🏥 Pharmacy Management System API`);
  console.log(`✅ Server running on http://localhost:${PORT}`);
  console.log(`📊 Database: SQLite (pharmacy.db)\n`);
});

module.exports = app;
