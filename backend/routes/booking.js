const express = require('express');
const pool = require('../db');
const router = express.Router();

router.post('/', async (req, res) => {
  const client = await pool.connect();
  const { client_id, voyage_id, cargo_type } = req.body;

  try {
    await client.query('BEGIN');

    const booking = await client.query(`
      INSERT INTO bookings
      (client_id, voyage_id, booking_ref, booking_cargo_type, booking_status)
      VALUES ($1,$2,'AUTO',$3,'Confirmed')
      RETURNING booking_id
    `, [client_id, voyage_id, cargo_type]);

    const bookingId = booking.rows[0].booking_id;

    await client.query(`
      INSERT INTO invoices
      (booking_id, inv_number, inv_total, inv_currency, inv_status, inv_issue_date)
      VALUES ($1,'AUTO',1000,'USD','Unpaid',NOW())
    `, [bookingId]);

    await client.query('COMMIT');
    res.json({ success: true });

  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).send(err.message);
  } finally {
    client.release();
  }
});

module.exports = router;