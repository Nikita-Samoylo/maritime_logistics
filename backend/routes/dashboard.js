const express = require('express');
const router = express.Router();
const { queryAsRole } = require('../db');

// Главный дашборд (статистика)
router.get('/', async (req, res) => {
  const role = req.headers['x-user-role'] || 'role_analyst';

  try {
    const vessels = await queryAsRole(role, 'SELECT COUNT(*) FROM "vessels"');
    const bookings = await queryAsRole(role, 'SELECT COUNT(*) FROM "bookings"');
    const revenue = await queryAsRole(role, 'SELECT COALESCE(SUM(inv_total),0) as total FROM "invoices"');

    res.json({
      vessels: vessels.rows[0].count,
      bookings: bookings.rows[0].count,
      revenue: revenue.rows[0].total
    });
  } catch (err) {
    res.json({
      vessels: '—',
      bookings: '—',
      revenue: '—'
    });
  }
});

// ✅ Новый маршрут — получить доступные VIEW
router.get('/views', async (req, res) => {
  const role = req.headers['x-user-role'] || 'role_analyst';

  const possibleViews = [
    'v_full_schedule',
    'v_sales_monitor',
    'v_vessel_utilization'
  ];

  const available = [];

  for (let view of possibleViews) {
    try {
      await queryAsRole(role, `SELECT * FROM ${view} LIMIT 1`);
      available.push(view);
    } catch (err) {
      if (err.code !== '42501') {
        console.error(err.message);
      }
    }
  }

  res.json(available);
});

// ✅ Получить данные конкретного VIEW
router.get('/view/:name', async (req, res) => {
  const role = req.headers['x-user-role'];
  const viewName = req.params.name;

  try {
    const result = await queryAsRole(role, `SELECT * FROM ${viewName}`);
    res.json(result.rows);
  } catch (err) {
    if (err.code === '42501') {
      return res.status(403).json({ error: 'Нет доступа к этому представлению' });
    }
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;