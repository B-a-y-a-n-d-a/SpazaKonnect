const db = require('../config/db');

// GET /api/deliveries/available — courier sees unassigned deliveries
const getAvailableDeliveries = async (req, res) => {
  try {
    const [deliveries] = await db.query(
      `SELECT d.*, o.total, o.delivery_address, o.notes AS order_notes,
              s.name AS shop_name, s.area, s.address AS shop_address,
              u.name AS customer_name
       FROM deliveries d
       JOIN orders  o ON d.order_id   = o.id
       JOIN shops   s ON o.shop_id    = s.id
       JOIN users   u ON o.customer_id = u.id
       WHERE d.status = 'unassigned' AND o.status = 'ready'
       ORDER BY d.created_at ASC`
    );
    res.json({ success: true, count: deliveries.length, deliveries });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// GET /api/deliveries/my — courier's active & past deliveries
const getMyDeliveries = async (req, res) => {
  try {
    const [deliveries] = await db.query(
      `SELECT d.*, o.total, o.delivery_address,
              s.name AS shop_name, s.area,
              u.name AS customer_name, u.phone AS customer_phone
       FROM deliveries d
       JOIN orders o ON d.order_id    = o.id
       JOIN shops  s ON o.shop_id     = s.id
       JOIN users  u ON o.customer_id = u.id
       WHERE d.courier_id = ?
       ORDER BY d.updated_at DESC`,
      [req.user.id]
    );
    res.json({ success: true, count: deliveries.length, deliveries });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// PUT /api/deliveries/:id/assign — courier claims a delivery
const assignDelivery = async (req, res) => {
  try {
    const [deliveries] = await db.query(
      'SELECT * FROM deliveries WHERE id = ? AND status = "unassigned"',
      [req.params.id]
    );
    if (deliveries.length === 0)
      return res.status(404).json({ success: false, message: 'Delivery not available.' });

    await db.query(
      'UPDATE deliveries SET courier_id = ?, status = "assigned" WHERE id = ?',
      [req.user.id, req.params.id]
    );

    // Also update order status
    await db.query(
      'UPDATE orders SET status = "out_for_delivery" WHERE id = ?',
      [deliveries[0].order_id]
    );

    res.json({ success: true, message: 'Delivery claimed! Head to the shop.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// PUT /api/deliveries/:id/status — update delivery status (courier only)
const updateDeliveryStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ['picked_up', 'delivered'];
    if (!validStatuses.includes(status))
      return res.status(400).json({ success: false, message: 'Status must be picked_up or delivered.' });

    const [deliveries] = await db.query(
      'SELECT * FROM deliveries WHERE id = ? AND courier_id = ?',
      [req.params.id, req.user.id]
    );
    if (deliveries.length === 0)
      return res.status(404).json({ success: false, message: 'Delivery not found.' });

    const updates = { status };
    if (status === 'picked_up') updates.pickup_time = new Date();
    if (status === 'delivered')  updates.delivered_at = new Date();

    await db.query('UPDATE deliveries SET ? WHERE id = ?', [updates, req.params.id]);

    // Mirror on order table
    if (status === 'delivered') {
      await db.query('UPDATE orders SET status = "delivered" WHERE id = ?', [deliveries[0].order_id]);
    }

    res.json({ success: true, message: `Delivery marked as ${status}.` });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

module.exports = { getAvailableDeliveries, getMyDeliveries, assignDelivery, updateDeliveryStatus };
