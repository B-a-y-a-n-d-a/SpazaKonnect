const db  = require('../config/db');
const sms = require('../utils/sms');

// POST /api/orders — place an order (customer only)
const placeOrder = async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const { shop_id, items, delivery_address, payment_method, notes } = req.body;
    // items = [{ product_id, quantity }, ...]

    if (!shop_id || !items || items.length === 0)
      return res.status(400).json({ success: false, message: 'shop_id and items are required.' });

    // Validate products + calculate total
    let total = 0;
    const enriched = [];

    for (const item of items) {
      const [rows] = await conn.query(
        'SELECT * FROM products WHERE id = ? AND shop_id = ? AND is_available = 1',
        [item.product_id, shop_id]
      );
      if (rows.length === 0) {
        await conn.rollback();
        return res.status(400).json({ success: false, message: `Product ${item.product_id} not available.` });
      }
      const product = rows[0];
      total += product.price * item.quantity;
      enriched.push({ ...item, unit_price: product.price });
    }

    // Create order
    const [orderResult] = await conn.query(
      'INSERT INTO orders (customer_id, shop_id, total, delivery_address, payment_method, notes) VALUES (?, ?, ?, ?, ?, ?)',
      [req.user.id, shop_id, total, delivery_address || null, payment_method || 'cash', notes || null]
    );
    const orderId = orderResult.insertId;

    // Insert order items
    for (const item of enriched) {
      await conn.query(
        'INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES (?, ?, ?, ?)',
        [orderId, item.product_id, item.quantity, item.unit_price]
      );
    }

    // Create delivery record (unassigned)
    await conn.query('INSERT INTO deliveries (order_id) VALUES (?)', [orderId]);

    await conn.commit();

    // Notify shop owner via SMS (non-blocking)
    try {
      const [shopRows] = await db.query(
        'SELECT u.phone FROM shops s JOIN users u ON s.owner_id = u.id WHERE s.id = ?',
        [shop_id]
      );
      if (shopRows[0]?.phone) {
        await sms.send(shopRows[0].phone, `SpazaConnect: New order #${orderId} received! Total: R${total.toFixed(2)}. Log in to confirm.`);
      }
    } catch (smsErr) {
      console.warn('SMS notification failed (non-critical):', smsErr.message);
    }

    res.status(201).json({ success: true, message: 'Order placed!', orderId, total });
  } catch (err) {
    await conn.rollback();
    console.error('Order error:', err);
    res.status(500).json({ success: false, message: 'Server error placing order.' });
  } finally {
    conn.release();
  }
};

// GET /api/orders/my — customer's own orders
const getMyOrders = async (req, res) => {
  try {
    const [orders] = await db.query(
      `SELECT o.*, s.name AS shop_name, s.area AS shop_area
       FROM orders o JOIN shops s ON o.shop_id = s.id
       WHERE o.customer_id = ? ORDER BY o.created_at DESC`,
      [req.user.id]
    );

    // Attach items to each order
    for (const order of orders) {
      const [items] = await db.query(
        `SELECT oi.*, p.name AS product_name, p.image_url
         FROM order_items oi JOIN products p ON oi.product_id = p.id
         WHERE oi.order_id = ?`,
        [order.id]
      );
      order.items = items;
    }

    res.json({ success: true, count: orders.length, orders });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// GET /api/orders/shop — shop owner sees their incoming orders
const getShopOrders = async (req, res) => {
  try {
    const [shops] = await db.query('SELECT id FROM shops WHERE owner_id = ?', [req.user.id]);
    if (shops.length === 0)
      return res.status(404).json({ success: false, message: 'No shop found.' });

    const { status } = req.query;
    let query = `SELECT o.*, u.name AS customer_name, u.phone AS customer_phone
                 FROM orders o JOIN users u ON o.customer_id = u.id
                 WHERE o.shop_id = ?`;
    const params = [shops[0].id];

    if (status) { query += ' AND o.status = ?'; params.push(status); }
    query += ' ORDER BY o.created_at DESC';

    const [orders] = await db.query(query, params);

    for (const order of orders) {
      const [items] = await db.query(
        `SELECT oi.*, p.name AS product_name FROM order_items oi
         JOIN products p ON oi.product_id = p.id WHERE oi.order_id = ?`,
        [order.id]
      );
      order.items = items;
    }

    res.json({ success: true, count: orders.length, orders });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// PUT /api/orders/:id/status — update order status (owner only)
const updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ['pending','confirmed','preparing','ready','out_for_delivery','delivered','cancelled'];
    if (!validStatuses.includes(status))
      return res.status(400).json({ success: false, message: 'Invalid status.' });

    const [shops] = await db.query('SELECT id FROM shops WHERE owner_id = ?', [req.user.id]);
    if (shops.length === 0)
      return res.status(404).json({ success: false, message: 'Shop not found.' });

    const [result] = await db.query(
      'UPDATE orders SET status = ? WHERE id = ? AND shop_id = ?',
      [status, req.params.id, shops[0].id]
    );

    if (result.affectedRows === 0)
      return res.status(404).json({ success: false, message: 'Order not found.' });

    // Notify customer when order is confirmed or out for delivery
    if (['confirmed', 'out_for_delivery', 'delivered'].includes(status)) {
      try {
        const [orderRows] = await db.query(
          'SELECT u.phone FROM orders o JOIN users u ON o.customer_id = u.id WHERE o.id = ?',
          [req.params.id]
        );
        const messages = {
          confirmed:          `SpazaConnect: Your order #${req.params.id} has been confirmed! Preparing now.`,
          out_for_delivery:   `SpazaConnect: Your order #${req.params.id} is on the way!`,
          delivered:          `SpazaConnect: Order #${req.params.id} delivered. Enjoy! Thank you for supporting local.`
        };
        if (orderRows[0]?.phone) {
          await sms.send(orderRows[0].phone, messages[status]);
        }
      } catch (smsErr) {
        console.warn('SMS notification failed (non-critical):', smsErr.message);
      }
    }

    res.json({ success: true, message: `Order status updated to "${status}".` });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

module.exports = { placeOrder, getMyOrders, getShopOrders, updateOrderStatus };
