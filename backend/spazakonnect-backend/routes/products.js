// routes/products.js
const express = require('express');
const router  = express.Router();
const { getProducts, addProduct, updateProduct, deleteProduct } = require('../controllers/productController');
const { protect, requireRole } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.get('/',        getProducts);
router.post('/',       protect, requireRole('owner'), upload.single('image'), addProduct);
router.put('/:id',     protect, requireRole('owner'), upload.single('image'), updateProduct);
router.delete('/:id',  protect, requireRole('owner'), deleteProduct);

module.exports = router;
