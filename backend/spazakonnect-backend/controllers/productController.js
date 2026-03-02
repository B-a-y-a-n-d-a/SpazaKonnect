const db = require('../config/db');

// GET /api/products?shop_id=X — list products for a shop
const getProducts = async (req, res) => {
  try {
    const { shop_id } = req.query;
    if (!shop_id)
      return res.status(400).json({ success: false, message: 'shop_id query param required.' });

    const [products] = await db.query(
      'SELECT * FROM products WHERE shop_id = ? ORDER BY category, name',
      [shop_id]
    );
    res.json({ success: true, count: products.length, products });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// POST /api/products — add product (owner only)
const addProduct = async (req, res) => {
  try {
    // Get owner's shop
    const [shops] = await db.query('SELECT id FROM shops WHERE owner_id = ?', [req.user.id]);
    if (shops.length === 0)
      return res.status(404).json({ success: false, message: 'Create your shop first.' });

    const { name, description, price, stock_qty, category } = req.body;
    if (!name || !price)
      return res.status(400).json({ success: false, message: 'Product name and price are required.' });

    const image_url = req.file ? `/uploads/${req.file.filename}` : null;

    const [result] = await db.query(
      'INSERT INTO products (shop_id, name, description, price, stock_qty, image_url, category) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [shops[0].id, name, description || null, price, stock_qty || 0, image_url, category || null]
    );

    res.status(201).json({ success: true, message: 'Product added.', productId: result.insertId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// PUT /api/products/:id — update product (owner only)
const updateProduct = async (req, res) => {
  try {
    const [shops] = await db.query('SELECT id FROM shops WHERE owner_id = ?', [req.user.id]);
    if (shops.length === 0)
      return res.status(404).json({ success: false, message: 'Shop not found.' });

    const [products] = await db.query(
      'SELECT * FROM products WHERE id = ? AND shop_id = ?',
      [req.params.id, shops[0].id]
    );
    if (products.length === 0)
      return res.status(404).json({ success: false, message: 'Product not found.' });

    const p = products[0];
    const { name, description, price, stock_qty, category, is_available } = req.body;
    const image_url = req.file ? `/uploads/${req.file.filename}` : p.image_url;

    await db.query(
      'UPDATE products SET name=?, description=?, price=?, stock_qty=?, image_url=?, category=?, is_available=? WHERE id=?',
      [
        name          || p.name,
        description   !== undefined ? description   : p.description,
        price         || p.price,
        stock_qty     !== undefined ? stock_qty     : p.stock_qty,
        image_url,
        category      !== undefined ? category      : p.category,
        is_available  !== undefined ? is_available  : p.is_available,
        req.params.id
      ]
    );

    res.json({ success: true, message: 'Product updated.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// DELETE /api/products/:id — delete product (owner only)
const deleteProduct = async (req, res) => {
  try {
    const [shops] = await db.query('SELECT id FROM shops WHERE owner_id = ?', [req.user.id]);
    if (shops.length === 0)
      return res.status(404).json({ success: false, message: 'Shop not found.' });

    const [result] = await db.query(
      'DELETE FROM products WHERE id = ? AND shop_id = ?',
      [req.params.id, shops[0].id]
    );

    if (result.affectedRows === 0)
      return res.status(404).json({ success: false, message: 'Product not found.' });

    res.json({ success: true, message: 'Product deleted.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

module.exports = { getProducts, addProduct, updateProduct, deleteProduct };
