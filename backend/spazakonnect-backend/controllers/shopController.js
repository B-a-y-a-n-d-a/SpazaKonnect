const db = require('../config/db');

// GET /api/shops — all active shops (optionally filter by area)
const getAllShops = async (req, res) => {
  try {
    const { area } = req.query;
    let query = 'SELECT s.*, u.name AS owner_name FROM shops s JOIN users u ON s.owner_id = u.id WHERE s.is_active = 1';
    const params = [];

    if (area) {
      query += ' AND s.area = ?';
      params.push(area);
    }

    query += ' ORDER BY s.created_at DESC';
    const [shops] = await db.query(query, params);
    res.json({ success: true, count: shops.length, shops });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// GET /api/shops/:id — single shop with products
const getShopById = async (req, res) => {
  try {
    const [shops] = await db.query(
      'SELECT s.*, u.name AS owner_name FROM shops s JOIN users u ON s.owner_id = u.id WHERE s.id = ?',
      [req.params.id]
    );
    if (shops.length === 0)
      return res.status(404).json({ success: false, message: 'Shop not found.' });

    const [products] = await db.query(
      'SELECT * FROM products WHERE shop_id = ? AND is_available = 1 ORDER BY category, name',
      [req.params.id]
    );

    res.json({ success: true, shop: shops[0], products });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// POST /api/shops — create shop (owner only)
const createShop = async (req, res) => {
  try {
    const { name, description, area, address, phone } = req.body;

    if (!name || !area)
      return res.status(400).json({ success: false, message: 'Shop name and area are required.' });

    // One shop per owner for MVP
    const [existing] = await db.query('SELECT id FROM shops WHERE owner_id = ?', [req.user.id]);
    if (existing.length > 0)
      return res.status(409).json({ success: false, message: 'You already have a registered shop.' });

    const logo_url = req.file ? `/uploads/${req.file.filename}` : null;

    const [result] = await db.query(
      'INSERT INTO shops (owner_id, name, description, area, address, phone, logo_url) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [req.user.id, name, description || null, area, address || null, phone || null, logo_url]
    );

    res.status(201).json({ success: true, message: 'Shop created.', shopId: result.insertId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// PUT /api/shops/:id — update shop (owner only)
const updateShop = async (req, res) => {
  try {
    const [shops] = await db.query('SELECT * FROM shops WHERE id = ? AND owner_id = ?', [req.params.id, req.user.id]);
    if (shops.length === 0)
      return res.status(404).json({ success: false, message: 'Shop not found or not yours.' });

    const { name, description, area, address, phone, is_active } = req.body;
    const logo_url = req.file ? `/uploads/${req.file.filename}` : shops[0].logo_url;

    await db.query(
      'UPDATE shops SET name=?, description=?, area=?, address=?, phone=?, logo_url=?, is_active=? WHERE id=?',
      [
        name        || shops[0].name,
        description !== undefined ? description : shops[0].description,
        area        || shops[0].area,
        address     !== undefined ? address     : shops[0].address,
        phone       !== undefined ? phone       : shops[0].phone,
        logo_url,
        is_active   !== undefined ? is_active   : shops[0].is_active,
        req.params.id
      ]
    );

    res.json({ success: true, message: 'Shop updated.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// GET /api/shops/my — owner's own shop
const getMyShop = async (req, res) => {
  try {
    const [shops] = await db.query('SELECT * FROM shops WHERE owner_id = ?', [req.user.id]);
    if (shops.length === 0)
      return res.status(404).json({ success: false, message: 'No shop found. Please create one.' });

    const [products] = await db.query('SELECT * FROM products WHERE shop_id = ? ORDER BY category, name', [shops[0].id]);
    res.json({ success: true, shop: shops[0], products });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

module.exports = { getAllShops, getShopById, createShop, updateShop, getMyShop };
