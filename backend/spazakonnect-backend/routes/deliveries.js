// routes/deliveries.js
const express = require('express');
const router  = express.Router();
const { getAvailableDeliveries, getMyDeliveries, assignDelivery, updateDeliveryStatus } = require('../controllers/deliveryController');
const { protect, requireRole } = require('../middleware/auth');

router.get('/available',      protect, requireRole('courier'), getAvailableDeliveries);
router.get('/my',             protect, requireRole('courier'), getMyDeliveries);
router.put('/:id/assign',     protect, requireRole('courier'), assignDelivery);
router.put('/:id/status',     protect, requireRole('courier'), updateDeliveryStatus);

module.exports = router;
