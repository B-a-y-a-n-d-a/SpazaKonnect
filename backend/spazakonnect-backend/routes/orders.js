const express = require('express');
const router  = express.Router();
const { placeOrder, getMyOrders, getShopOrders, updateOrderStatus } = require('../controllers/orderController');
const { protect, requireRole } = require('../middleware/auth');

router.post('/',              protect, requireRole('customer'),           placeOrder);
router.get('/my',             protect, requireRole('customer'),           getMyOrders);
router.get('/shop',           protect, requireRole('owner'),              getShopOrders);
router.put('/:id/status',     protect, requireRole('owner'),              updateOrderStatus);

module.exports = router;
