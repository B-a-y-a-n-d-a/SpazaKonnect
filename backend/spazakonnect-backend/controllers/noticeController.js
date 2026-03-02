const db = require('../config/db');

// GET /api/notices?area=Soweto — get notices for an area
const getNotices = async (req, res) => {
  try {
    const { area } = req.query;
    let query = `SELECT n.*, s.name AS shop_name, s.logo_url AS shop_logo
                 FROM notices n JOIN shops s ON n.shop_id = s.id`;
    const params = [];

    if (area) {
      query += ' WHERE n.area = ?';
      params.push(area);
    }

    query += ' ORDER BY n.created_at DESC LIMIT 50';
    const [notices] = await db.query(query, params);
    res.json({ success: true, count: notices.length, notices });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// POST /api/notices — shop owner posts a notice
const createNotice = async (req, res) => {
  try {
    const [shops] = await db.query('SELECT * FROM shops WHERE owner_id = ?', [req.user.id]);
    if (shops.length === 0)
      return res.status(404).json({ success: false, message: 'Create your shop first.' });

    const { title, content } = req.body;
    if (!title || !content)
      return res.status(400).json({ success: false, message: 'Title and content are required.' });

    const [result] = await db.query(
      'INSERT INTO notices (shop_id, area, title, content) VALUES (?, ?, ?, ?)',
      [shops[0].id, shops[0].area, title, content]
    );

    res.status(201).json({ success: true, message: 'Notice posted!', noticeId: result.insertId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// DELETE /api/notices/:id — owner deletes their own notice
const deleteNotice = async (req, res) => {
  try {
    const [shops] = await db.query('SELECT id FROM shops WHERE owner_id = ?', [req.user.id]);
    if (shops.length === 0)
      return res.status(404).json({ success: false, message: 'Shop not found.' });

    const [result] = await db.query(
      'DELETE FROM notices WHERE id = ? AND shop_id = ?',
      [req.params.id, shops[0].id]
    );

    if (result.affectedRows === 0)
      return res.status(404).json({ success: false, message: 'Notice not found.' });

    res.json({ success: true, message: 'Notice deleted.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// GET /api/notices/insights — Huawei ModelArts mock (demo AI endpoint)
const getInsights = async (req, res) => {
  try {
    const [shops] = await db.query('SELECT id FROM shops WHERE owner_id = ?', [req.user.id]);
    if (shops.length === 0)
      return res.status(404).json({ success: false, message: 'Shop not found.' });

    // Pull real order data to make the mock feel realistic
    const [topProducts] = await db.query(
      `SELECT p.name, SUM(oi.quantity) AS total_sold
       FROM order_items oi JOIN products p ON oi.product_id = p.id
       WHERE p.shop_id = ? GROUP BY p.id ORDER BY total_sold DESC LIMIT 3`,
      [shops[0].id]
    );

    // Mock ModelArts response — replace with real API call post-MVP
    res.json({
      success: true,
      powered_by: 'Huawei Cloud ModelArts',
      insights: {
        demand_forecast: {
          message: 'Based on your sales trends, stock up on your top products before the weekend.',
          top_products: topProducts.length > 0 ? topProducts : [
            { name: 'Bread', total_sold: 42 },
            { name: 'Milk', total_sold: 38 },
            { name: 'Eggs', total_sold: 31 }
          ]
        },
        recommended_restock: ['Bread', 'Milk', 'Cold Drinks'],
        peak_hours: '11:00 – 13:00 and 17:00 – 19:00',
        weekly_tip: 'Shops in your area see 30% more orders on Fridays. Make sure you are fully stocked by Thursday evening.'
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

module.exports = { getNotices, createNotice, deleteNotice, getInsights };
