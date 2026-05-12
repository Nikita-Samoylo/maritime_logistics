// backend/routes/booking.js
const express = require('express');
const router = express.Router();
const { queryAsRole } = require('../db');

router.post('/', async (req, res) => {
  const { client_id, voyage_id, cargo_type } = req.body;
  const role = req.headers['x-user-role'] || 'role_admin';

  try {
    // Выполняем создание заказа через роль БД
    const booking = await queryAsRole(role, `
      INSERT INTO bookings (client_id, booking_ref, booking_cargo_type, booking_status)
      VALUES ($1, 'BK-' || floor(random()*1000000), $2, 'Confirmed')
      RETURNING booking_id
    `, [client_id, cargo_type]);

    res.json({ success: true, bookingId: booking.rows[0].booking_id });
  } catch (err) {
    console.error(err);
    res.status(500).send(err.message);
  }
});

module.exports = router;