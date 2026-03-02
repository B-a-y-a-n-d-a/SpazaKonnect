const express = require('express');
const router  = express.Router();
const { getAllShops, getShopById, createShop, updateShop, getMyShop } = require('../controllers/shopController');
const { protect, requireRole } = require('../middleware/auth');
const upload  = require('../middleware/upload');

router.get('/',       getAllShops);
router.get('/my',     protect, requireRole('owner'), getMyShop);
router.get('/:id',    getShopById);
router.post('/',      protect, requireRole('owner'), upload.single('logo'), createShop);
router.put('/:id',    protect, requireRole('owner'), upload.single('logo'), updateShop);

module.exports = router;
