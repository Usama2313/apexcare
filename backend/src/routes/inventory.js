const express = require('express');
const router = express.Router();
const inventoryController = require('../controllers/inventoryController');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);

router.get('/', inventoryController.getInventory);
router.get('/summary', inventoryController.getSummary);
router.get('/batches/:medicineId', inventoryController.getBatchesByMedicine);

router.post('/batches', authorize('admin', 'pharmacist'), inventoryController.addBatch);
router.put('/batches/:id', authorize('admin', 'pharmacist'), inventoryController.updateBatch);
router.post('/adjust', authorize('admin', 'pharmacist'), inventoryController.adjustStock);

module.exports = router;
