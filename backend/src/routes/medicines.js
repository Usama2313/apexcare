const express = require('express');
const router = express.Router();
const medicineController = require('../controllers/medicineController');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);

router.get('/', medicineController.getAll);
router.get('/categories', medicineController.getCategories);
router.get('/search', medicineController.searchMedicines);
router.get('/low-stock', medicineController.getLowStock);
router.get('/expiring', medicineController.getExpiring);
router.get('/:id', medicineController.getById);

router.post('/', authorize('admin', 'pharmacist'), medicineController.create);
router.put('/:id', authorize('admin', 'pharmacist'), medicineController.update);
router.delete('/:id', authorize('admin'), medicineController.remove);

module.exports = router;
