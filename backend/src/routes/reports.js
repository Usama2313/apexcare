const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);

router.get('/dashboard', reportController.getDashboardKPIs);
router.get('/sales', reportController.getSalesReport);
router.get('/purchases', reportController.getPurchaseReport);
router.get('/profit-loss', authorize('admin'), reportController.getProfitLossReport);
router.get('/top-medicines', reportController.getTopSellingMedicines);

module.exports = router;
