const express = require('express');
const router  = express.Router();
const { getNotices, createNotice, deleteNotice, getInsights } = require('../controllers/noticeController');
const { protect, requireRole } = require('../middleware/auth');

router.get('/',           getNotices);
router.post('/',          protect, requireRole('owner'), createNotice);
router.delete('/:id',     protect, requireRole('owner'), deleteNotice);
router.get('/insights',   protect, requireRole('owner'), getInsights);

module.exports = router;
