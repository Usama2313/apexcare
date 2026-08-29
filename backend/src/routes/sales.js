const express = require('express');
const router = express.Router();
const salesController = require('../controllers/salesController');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);

router.post('/', salesController.createSale);
router.get('/', salesController.getAllSales);
router.get('/today', salesController.getTodaySalesSummary);
router.get('/:id', salesController.getSaleById);
router.post('/return', salesController.returnSaleItem);

module.exports = router;
