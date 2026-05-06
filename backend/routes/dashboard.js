const express = require('express');
const pool = require('../db');
const router = express.Router();

router.get('/', async (req, res) => {
  const vessels = await pool.query('SELECT COUNT(*) FROM vessels');
  const bookings = await pool.query('SELECT COUNT(*) FROM bookings');
  const revenue = await pool.query('SELECT COALESCE(SUM(inv_total),0) FROM invoices');

  res.json({
    vessels: vessels.rows[0].count,
    bookings: bookings.rows[0].count,
    revenue: revenue.rows[0].coalesce
  });
});

module.exports = router;