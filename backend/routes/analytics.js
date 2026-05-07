const express = require('express');
const router = express.Router();
const { queryAsRole } = require('../db');

// Хелпер для обработки ошибок аналитики
const handleAnalyticsError = (err, res, role) => {
  if (err.code === '42501') {
    return res.status(403).json({ error: `PostgreSQL: Роли ${role} запрещен доступ к этой аналитике` });
  }
  res.status(500).json({ error: err.message });
};

/* 1. Количество судов по классу */
router.get('/vessels-by-class', async (req, res) => {
  const role = req.headers['x-user-role'];
  try {
    const result = await queryAsRole(role, `
      SELECT vc.class_name, COUNT(v.vessel_id) AS vessels_count
      FROM Vessel_Classes vc
      LEFT JOIN Vessels v ON vc.class_id = v.class_id
      GROUP BY vc.class_name ORDER BY vessels_count DESC
    `);
    res.json(result.rows);
  } catch (err) { handleAnalyticsError(err, res, role); }
});

/* 2. Контейнеры по типу */
router.get('/containers-by-type', async (req, res) => {
  const role = req.headers['x-user-role'];
  try {
    const result = await queryAsRole(role, `SELECT ctype_code, COUNT(*) AS container_count FROM Containers GROUP BY ctype_code ORDER BY container_count DESC`);
    res.json(result.rows);
  } catch (err) { handleAnalyticsError(err, res, role); }
});

/* 3. Заказы по типу груза */
router.get('/orders-by-cargo', async (req, res) => {
  const role = req.headers['x-user-role'];
  try {
    const result = await queryAsRole(role, `SELECT booking_cargo_type, COUNT(*) AS total_orders FROM Bookings GROUP BY booking_cargo_type`);
    res.json(result.rows);
  } catch (err) { handleAnalyticsError(err, res, role); }
});

/* 4. Средний вес контейнера */
router.get('/avg-container-weight', async (req, res) => {
  const role = req.headers['x-user-role'];
  try {
    const result = await queryAsRole(role, `SELECT ROUND(AVG(cont_gross_weight),2) AS avg_container_weight FROM Containers`);
    res.json(result.rows);
  } catch (err) { handleAnalyticsError(err, res, role); }
});

/* 5. Средний вес bulk */
router.get('/avg-bulk-weight', async (req, res) => {
  const role = req.headers['x-user-role'];
  try {
    const result = await queryAsRole(role, `SELECT ROUND(AVG(bulk_weight),2) AS avg_bulk_weight FROM Bulk_Cargo_Details`);
    res.json(result.rows);
  } catch (err) { handleAnalyticsError(err, res, role); }
});

/* 6. Самый загруженный терминал */
router.get('/top-terminal', async (req, res) => {
  const role = req.headers['x-user-role'];
  try {
    const result = await queryAsRole(role, `
      SELECT t.terminal_name, COUNT(vpc.call_id) AS total_calls
      FROM Terminals t
      JOIN Voyage_Port_Calls vpc ON t.terminal_id = vpc.terminal_id
      GROUP BY t.terminal_name ORDER BY total_calls DESC LIMIT 1
    `);
    res.json(result.rows);
  } catch (err) { handleAnalyticsError(err, res, role); }
});

/* 7. Средний доход на рейс */
router.get('/avg-revenue-per-voyage', async (req, res) => {
  const role = req.headers['x-user-role'];
  try {
    const result = await queryAsRole(role, `
      SELECT ROUND(AVG(route_revenue),2) AS avg_revenue_per_voyage
      FROM (
          SELECT v.voyage_id, SUM(i.inv_total) AS route_revenue FROM Voyages v
          JOIN Booking_Legs bl ON v.voyage_id = bl.voyage_id
          JOIN Bookings b ON bl.booking_id = b.booking_id
          JOIN Invoices i ON b.booking_id = i.booking_id
          GROUP BY v.voyage_id
      ) sub
    `);
    res.json(result.rows);
  } catch (err) { handleAnalyticsError(err, res, role); }
});

/* 8. Самый используемый тип контейнера */
router.get('/top-container-type', async (req, res) => {
  const role = req.headers['x-user-role'];
  try {
    const result = await queryAsRole(role, `SELECT ctype_code, COUNT(*) AS usage_count FROM Containers GROUP BY ctype_code ORDER BY usage_count DESC LIMIT 1`);
    res.json(result.rows);
  } catch (err) { handleAnalyticsError(err, res, role); }
});

/* 9. Среднее количество заказов на рейс */
router.get('/avg-orders-per-voyage', async (req, res) => {
  const role = req.headers['x-user-role'];
  try {
    const result = await queryAsRole(role, `
      SELECT ROUND(AVG(order_count),2) AS avg_orders_per_voyage
      FROM (
          SELECT v.voyage_id, COUNT(b.booking_id) AS order_count FROM Voyages v
          JOIN Booking_Legs bl ON v.voyage_id = bl.voyage_id
          JOIN Bookings b ON bl.booking_id = b.booking_id
          GROUP BY v.voyage_id
      ) sub
    `);
    res.json(result.rows);
  } catch (err) { handleAnalyticsError(err, res, role); }
});

/* 10. Загруженность судов (%) */
router.get('/vessel-load', async (req, res) => {
  const role = req.headers['x-user-role'];
  try {
    const result = await queryAsRole(role, `SELECT * FROM v_vessel_utilization`); // Используем твою VIEW
    res.json(result.rows);
  } catch (err) { handleAnalyticsError(err, res, role); }
});

/* 11. Самый тяжёлый рейс */
router.get('/heaviest-voyage', async (req, res) => {
  const role = req.headers['x-user-role'];
  try {
    const result = await queryAsRole(role, `
      SELECT v.voyage_number, SUM(c.cont_gross_weight) AS total_weight
      FROM Voyages v
      JOIN Booking_Legs bl ON v.voyage_id = bl.voyage_id
      JOIN Bookings b ON bl.booking_id = b.booking_id
      JOIN Containers c ON b.booking_id = c.booking_id
      GROUP BY v.voyage_number ORDER BY total_weight DESC LIMIT 1
    `);
    res.json(result.rows);
  } catch (err) { handleAnalyticsError(err, res, role); }
});

/* 12. Судна без активных рейсов */
router.get('/inactive-vessels', async (req, res) => {
  const role = req.headers['x-user-role'];
  try {
    const result = await queryAsRole(role, `
      SELECT v.vessel_name FROM Vessels v
      WHERE NOT EXISTS (SELECT 1 FROM Voyages voy WHERE voy.vessel_id = v.vessel_id AND voy.voyage_status = 'Active')
    `);
    res.json(result.rows);
  } catch (err) { handleAnalyticsError(err, res, role); }
});

/* 13. Доход по месяцам */
router.get('/revenue-by-month', async (req, res) => {
  const role = req.headers['x-user-role'];
  try {
    const result = await queryAsRole(role, `SELECT DATE_TRUNC('month', inv_issue_date) AS month, SUM(inv_total) AS revenue FROM Invoices GROUP BY month ORDER BY month`);
    res.json(result.rows);
  } catch (err) { handleAnalyticsError(err, res, role); }
});

/* 14. Доход по типам судов */
router.get('/revenue-by-vessel-class', async (req, res) => {
  const role = req.headers['x-user-role'];
  try {
    const result = await queryAsRole(role, `
      SELECT vc.class_name, SUM(i.inv_total) AS revenue
      FROM Vessel_Classes vc
      JOIN Vessels v ON vc.class_id = v.class_id
      JOIN Voyages voy ON v.vessel_id = voy.vessel_id
      JOIN Booking_Legs bl ON voy.voyage_id = bl.voyage_id
      JOIN Bookings b ON bl.booking_id = b.booking_id
      JOIN Invoices i ON b.booking_id = i.booking_id
      GROUP BY vc.class_name ORDER BY revenue DESC
    `);
    res.json(result.rows);
  } catch (err) { handleAnalyticsError(err, res, role); }
});

/* 15. Доход на единицу контейнера */
router.get('/revenue-per-container', async (req, res) => {
  const role = req.headers['x-user-role'];
  try {
    const result = await queryAsRole(role, `
      SELECT ROUND(SUM(i.inv_total) / NULLIF(COUNT(c.cont_id),0),2) AS revenue_per_container
      FROM Containers c
      JOIN Bookings b ON c.booking_id = b.booking_id
      JOIN Invoices i ON b.booking_id = i.booking_id
    `);
    res.json(result.rows);
  } catch (err) { handleAnalyticsError(err, res, role); }
});

/* 16. Эффективность терминалов */
router.get('/terminal-efficiency', async (req, res) => {
  const role = req.headers['x-user-role'];
  try {
    const result = await queryAsRole(role, `
      SELECT t.terminal_name, SUM(i.inv_total) AS revenue
      FROM Terminals t
      JOIN Voyage_Port_Calls vpc ON t.terminal_id = vpc.terminal_id
      JOIN Booking_Legs bl ON vpc.voyage_id = bl.voyage_id
      JOIN Bookings b ON bl.booking_id = b.booking_id
      JOIN Invoices i ON b.booking_id = i.booking_id
      GROUP BY t.terminal_name ORDER BY revenue DESC
    `);
    res.json(result.rows);
  } catch (err) { handleAnalyticsError(err, res, role); }
});

/* 17. Самые прибыльные направления */
router.get('/profitable-directions', async (req, res) => {
  const role = req.headers['x-user-role'];
  try {
    const result = await queryAsRole(role, `
      SELECT c1.country_name AS origin, c2.country_name AS destination, SUM(i.inv_total) AS revenue
      FROM Voyage_Port_Calls vpc1
      JOIN Voyage_Port_Calls vpc2 ON vpc1.voyage_id = vpc2.voyage_id
      JOIN Ports p1 ON vpc1.port_id = p1.port_id
      JOIN Ports p2 ON vpc2.port_id = p2.port_id
      JOIN Countries c1 ON p1.iso_code = c1.iso_code
      JOIN Countries c2 ON p2.iso_code = c2.iso_code
      JOIN Booking_Legs bl ON vpc1.voyage_id = bl.voyage_id
      JOIN Bookings b ON bl.booking_id = b.booking_id
      JOIN Invoices i ON b.booking_id = i.booking_id
      WHERE vpc1.call_sequence = 1 AND vpc2.call_sequence = 2
      GROUP BY origin, destination ORDER BY revenue DESC
    `);
    res.json(result.rows);
  } catch (err) { handleAnalyticsError(err, res, role); }
});

/* 18. Рейтинг судов */
router.get('/vessel-ranking', async (req, res) => {
  const role = req.headers['x-user-role'];
  try {
    const result = await queryAsRole(role, `
      SELECT v.vessel_name, SUM(i.inv_total) AS revenue,
             RANK() OVER (ORDER BY SUM(i.inv_total) DESC) AS rank_position
      FROM Vessels v
      JOIN Voyages voy ON v.vessel_id = voy.vessel_id
      JOIN Booking_Legs bl ON voy.voyage_id = bl.voyage_id
      JOIN Bookings b ON bl.booking_id = b.booking_id
      JOIN Invoices i ON b.booking_id = i.booking_id
      GROUP BY v.vessel_name
    `);
    res.json(result.rows);
  } catch (err) { handleAnalyticsError(err, res, role); }
});

module.exports = router;