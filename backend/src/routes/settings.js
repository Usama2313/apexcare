const express = require('express');
const router = express.Router();
const settingController = require('../controllers/settingController');
const { authenticate, authorize } = require('../middleware/auth');
const multer = require('multer');
const path = require('path');

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, path.join(__dirname, '../../public/uploads/'));
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname) || '.png';
    const uniqueName = 'logo-' + Date.now() + ext;
    cb(null, uniqueName);
  }
});

const upload = multer({ storage: storage });

router.use(authenticate);

router.get('/', settingController.getAllSettings);
router.put('/', authorize('admin'), settingController.updateSettings);
// New route for logo upload
router.post('/logo', authorize('admin'), upload.single('logo'), settingController.uploadLogo);

module.exports = router;
