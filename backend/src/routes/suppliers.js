const express = require('express');
const router = express.Router();
const supplierController = require('../controllers/supplierController');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);

router.get('/', supplierController.getAllSuppliers);
router.get('/:id', supplierController.getSupplierById);
router.post('/', authorize('admin', 'pharmacist'), supplierController.createSupplier);
router.put('/:id', authorize('admin', 'pharmacist'), supplierController.updateSupplier);
router.post('/:id/payment', authorize('admin', 'pharmacist'), supplierController.recordSupplierPayment);

module.exports = router;
