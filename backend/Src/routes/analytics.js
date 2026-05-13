const express = require('express');
const router = express.Router();
const { queryAsRole } = require('../db');

const handleAnalyticsError = (err, res, role) => {
  console.error(`Analytics Error (${role}):`, err);
  if (err.code === '42501') {
    return res.status(403).json({ error: `Роли ${role} запрещен доступ к этой аналитике` });
  }
  res.status(500).json({ error: err.message });
};

// 1. Статус и характеристики судов
router.get('/vessels-status-directory', async (req, res) => {
  const role = req.headers['x-user-role'];
  try {
    const result = await queryAsRole(role, `
      SELECT 
        v.vessel_name, 
        v.vessel_imo, 
        vc.class_name, 
        v.vessel_build_year, 
        voy.voyage_number AS current_voyage,
        COALESCE(voy.voyage_status, 'Idle') AS status
      FROM Vessels v
      JOIN Vessel_Classes vc ON v.class_id = vc.class_id
      LEFT JOIN Voyages voy ON v.vessel_id = voy.vessel_id AND voy.voyage_status = 'Active'
      ORDER BY status DESC, v.vessel_name
    `);
    res.json(result.rows);
  } catch (err) { handleAnalyticsError(err, res, role); }
});

// 2. Реестр заказов клиентов
router.get('/clients-orders-registry', async (req, res) => {
  const role = req.headers['x-user-role'];
  try {
    const result = await queryAsRole(role, `
      SELECT 
        cl.client_company, 
        b.booking_ref, 
        b.booking_cargo_type, 
        b.booking_status, 
        b.booking_id
      FROM Bookings b
      JOIN Clients cl ON b.client_id = cl.client_id
      ORDER BY b.booking_id DESC
    `);
    res.json(result.rows);
  } catch (err) { handleAnalyticsError(err, res, role); }
});

// 3. Расписание активных рейсов (Port Calls)
router.get('/active-voyages-schedule', async (req, res) => {
  const role = req.headers['x-user-role'];
  try {
    const result = await queryAsRole(role, `
      SELECT 
        voy.voyage_number, 
        v.vessel_name, 
        vpc.call_sequence, 
        p.port_name, 
        t.terminal_name, 
        vpc.call_eta, 
        vpc.call_etd
      FROM Voyage_Port_Calls vpc
      JOIN Voyages voy ON vpc.voyage_id = voy.voyage_id
      JOIN Vessels v ON voy.vessel_id = v.vessel_id
      JOIN Ports p ON vpc.port_id = p.port_id
      JOIN Terminals t ON vpc.terminal_id = t.terminal_id
      WHERE voy.voyage_status = 'Active'
      ORDER BY voy.voyage_number, vpc.call_sequence
    `);
    res.json(result.rows);
  } catch (err) { handleAnalyticsError(err, res, role); }
});

// 4. Реестр неоплаченных счетов
router.get('/unpaid-invoices-registry', async (req, res) => {
  const role = req.headers['x-user-role'];
  try {
    const result = await queryAsRole(role, `
      SELECT 
        i.inv_number, 
        cl.client_company, 
        b.booking_ref, 
        i.inv_total, 
        i.inv_currency, 
        i.inv_issue_date
      FROM Invoices i
      JOIN Bookings b ON i.booking_id = b.booking_id
      JOIN Clients cl ON b.client_id = cl.client_id
      WHERE i.inv_status = 'Unpaid'
      ORDER BY i.inv_issue_date ASC
    `);
    res.json(result.rows);
  } catch (err) { handleAnalyticsError(err, res, role); }
});

// 5. Детализация услуг в счетах (Line Items)
router.get('/invoice-lines-detail', async (req, res) => {
  const role = req.headers['x-user-role'];
  try {
    const result = await queryAsRole(role, `
      SELECT 
        i.inv_number, 
        cl.client_company, 
        il.line_charge_type, 
        il.line_quantity, 
        il.line_unit_price, 
        il.line_total
      FROM Invoice_Lines il
      JOIN Invoices i ON il.inv_id = i.inv_id
      JOIN Bookings b ON i.booking_id = b.booking_id
      JOIN Clients cl ON b.client_id = cl.client_id
      ORDER BY i.inv_number DESC
    `);
    res.json(result.rows);
  } catch (err) { handleAnalyticsError(err, res, role); }
});

// 6. Дислокация флота (GPS данные)
router.get('/fleet-location', async (req, res) => {
  const role = req.headers['x-user-role'];
  try {
    const result = await queryAsRole(role, `
      SELECT DISTINCT ON (v.vessel_id) 
        v.vessel_name, 
        vt.telemetry_position, 
        vt.telemetry_speed, 
        voy.voyage_number, 
        vt.telemetry_recorded_at
      FROM Vessels v
      JOIN Vessel_Telemetry vt ON v.vessel_id = vt.vessel_id
      JOIN Voyages voy ON v.vessel_id = voy.vessel_id
      WHERE voy.voyage_status = 'Active'
      ORDER BY v.vessel_id, vt.telemetry_recorded_at DESC
    `);
    res.json(result.rows);
  } catch (err) { handleAnalyticsError(err, res, role); }
});

// 7. Свободные места на текущих рейсах (Capacity check)
router.get('/voyage-available-space', async (req, res) => {
  const role = req.headers['x-user-role'];
  try {
    const result = await queryAsRole(role, `
      SELECT 
        v.vessel_name, 
        voy.voyage_number, 
        vc.class_max_teu, 
        COUNT(c.cont_id) AS occupied_teu,
        (vc.class_max_teu - COUNT(c.cont_id)) AS free_teu_space
      FROM Voyages voy
      JOIN Vessels v ON voy.vessel_id = v.vessel_id
      JOIN Vessel_Classes vc ON v.class_id = vc.class_id
      LEFT JOIN Booking_Legs bl ON voy.voyage_id = bl.voyage_id
      LEFT JOIN Containers c ON bl.booking_id = c.booking_id
      WHERE voy.voyage_status = 'Active'
        AND vc.class_vessel_type = 'Container'
      GROUP BY v.vessel_name, voy.voyage_number, vc.class_max_teu
      ORDER BY free_teu_space DESC
    `);
    res.json(result.rows);
  } catch (err) { handleAnalyticsError(err, res, role); }
});

// 8. Суда, идущие со скоростью ниже 15 узлов
router.get('/low-speed-vessels', async (req, res) => {
  const role = req.headers['x-user-role'];
  try {
    const result = await queryAsRole(role, `
      SELECT DISTINCT ON (v.vessel_id) 
        v.vessel_name, 
        vt.telemetry_speed, 
        vt.telemetry_position, 
        voy.voyage_number
      FROM Vessel_Telemetry vt
      JOIN Vessels v ON vt.vessel_id = v.vessel_id
      JOIN Voyages voy ON v.vessel_id = voy.vessel_id
      WHERE vt.telemetry_speed < 15 
        AND voy.voyage_status = 'Active'
      ORDER BY v.vessel_id, vt.telemetry_recorded_at DESC
    `);
    res.json(result.rows);
  } catch (err) { handleAnalyticsError(err, res, role); }
});

// 9. Ожидаемые прибытия в порты в ближайшие 24 часа
router.get('/arrivals-next-24h', async (req, res) => {
  const role = req.headers['x-user-role'];
  try {
    const result = await queryAsRole(role, `
      SELECT 
        v.vessel_name, 
        p.port_name, 
        vpc.call_eta, 
        voy.voyage_number
      FROM Voyage_Port_Calls vpc
      JOIN Voyages voy ON vpc.voyage_id = voy.voyage_id
      JOIN Vessels v ON voy.vessel_id = v.vessel_id
      JOIN Ports p ON vpc.port_id = p.port_id
      WHERE vpc.call_eta BETWEEN NOW() AND NOW() + INTERVAL '24 hours'
      ORDER BY vpc.call_eta ASC
    `);
    res.json(result.rows);
  } catch (err) { handleAnalyticsError(err, res, role); }
});

// 10. Полный список экипажей по судам
router.get('/crew-list-all', async (req, res) => {
  const role = req.headers['x-user-role'];
  try {
    const result = await queryAsRole(role, `
      SELECT 
        v.vessel_name, 
        cm.crew_full_name, 
        cm.crew_role, 
        cnt.country_name AS nationality
      FROM Crew_Members cm
      JOIN Vessels v ON cm.vessel_id = v.vessel_id
      JOIN Countries cnt ON cm.iso_code = cnt.iso_code
      ORDER BY v.vessel_name
    `);
    res.json(result.rows);
  } catch (err) { handleAnalyticsError(err, res, role); }
});

// 11. Активные заказы, по которым не выставлены счета
router.get('/bookings-no-invoices', async (req, res) => {
  const role = req.headers['x-user-role'];
  try {
    const result = await queryAsRole(role, `
      SELECT 
        b.booking_ref, 
        cl.client_company, 
        b.booking_status, 
        b.booking_cargo_type
      FROM Bookings b
      JOIN Clients cl ON b.client_id = cl.client_id
      WHERE NOT EXISTS (
        SELECT 1 FROM Invoices i WHERE i.booking_id = b.booking_id
      )
      AND b.booking_status != 'Cancelled'
    `);
    res.json(result.rows);
  } catch (err) { handleAnalyticsError(err, res, role); }
});

// 12. Средний чек по каждому клиенту
router.get('/avg-client-invoice', async (req, res) => {
  const role = req.headers['x-user-role'];
  try {
    const result = await queryAsRole(role, `
      SELECT 
        cl.client_company, 
        ROUND(AVG(i.inv_total), 2) AS avg_invoice_value, 
        i.inv_currency
      FROM Invoices i
      JOIN Bookings b ON i.booking_id = b.booking_id
      JOIN Clients cl ON b.client_id = cl.client_id
      GROUP BY cl.client_company, i.inv_currency 
      ORDER BY avg_invoice_value DESC
    `);
    res.json(result.rows);
  } catch (err) { handleAnalyticsError(err, res, role); }
});

// 13. Распределение судов по классам
router.get('/vessels-by-class', async (req, res) => {
  const role = req.headers['x-user-role'];
  try {
    const result = await queryAsRole(role, `
      SELECT 
        vc.class_name, 
        COUNT(v.vessel_id) AS vessels_count 
      FROM Vessel_Classes vc 
      LEFT JOIN Vessels v ON vc.class_id = v.class_id 
      GROUP BY vc.class_name 
      ORDER BY vessels_count DESC
    `);
    res.json(result.rows);
  } catch (err) { handleAnalyticsError(err, res, role); }
});

// 14. Количество контейнеров по типам (ISO коды)
router.get('/containers-by-type', async (req, res) => {
  const role = req.headers['x-user-role'];
  try {
    const result = await queryAsRole(role, `
      SELECT 
        ctype_code, 
        COUNT(*) AS container_count 
      FROM Containers 
      GROUP BY ctype_code 
      ORDER BY container_count DESC
    `);
    res.json(result.rows);
  } catch (err) { handleAnalyticsError(err, res, role); }
});

// 15. Количество заказов по типам груза
router.get('/orders-by-cargo', async (req, res) => {
  const role = req.headers['x-user-role'];
  try {
    const result = await queryAsRole(role, `
      SELECT 
        booking_cargo_type, 
        COUNT(*) AS total_orders 
      FROM Bookings 
      GROUP BY booking_cargo_type
    `);
    res.json(result.rows);
  } catch (err) { handleAnalyticsError(err, res, role); }
});

// 16. Средний вес контейнера в системе
router.get('/avg-container-weight', async (req, res) => {
  const role = req.headers['x-user-role'];
  try {
    const result = await queryAsRole(role, `
      SELECT 
        ROUND(AVG(cont_gross_weight), 2) AS avg_container_weight 
      FROM Containers
    `);
    res.json(result.rows);
  } catch (err) { handleAnalyticsError(err, res, role); }
});

// 17. Средний вес партий насыпного груза
router.get('/avg-bulk-weight', async (req, res) => {
  const role = req.headers['x-user-role'];
  try {
    const result = await queryAsRole(role, `
      SELECT 
        ROUND(AVG(bulk_weight), 2) AS avg_bulk_weight 
      FROM Bulk_Cargo_Details
    `);
    res.json(result.rows);
  } catch (err) { handleAnalyticsError(err, res, role); }
});

// 18. Самый посещаемый терминал
router.get('/top-terminal', async (req, res) => {
  const role = req.headers['x-user-role'];
  try {
    const result = await queryAsRole(role, `
      SELECT 
        t.terminal_name, 
        COUNT(vpc.call_id) AS total_calls 
      FROM Terminals t 
      JOIN Voyage_Port_Calls vpc ON t.terminal_id = vpc.terminal_id 
      GROUP BY t.terminal_name 
      ORDER BY total_calls DESC 
      LIMIT 1
    `);
    res.json(result.rows);
  } catch (err) { handleAnalyticsError(err, res, role); }
});

// 19. Средняя выручка на один рейс
router.get('/avg-revenue-per-voyage', async (req, res) => {
  const role = req.headers['x-user-role'];
  try {
    const result = await queryAsRole(role, `
      SELECT 
        ROUND(AVG(route_revenue), 2) AS avg_revenue_per_voyage 
      FROM (
        SELECT 
          v.voyage_id, 
          SUM(i.inv_total) AS route_revenue 
        FROM Voyages v 
        JOIN Booking_Legs bl ON v.voyage_id = bl.voyage_id 
        JOIN Bookings b ON bl.booking_id = b.booking_id 
        JOIN Invoices i ON b.booking_id = i.booking_id 
        GROUP BY v.voyage_id
      ) sub
    `);
    res.json(result.rows);
  } catch (err) { handleAnalyticsError(err, res, role); }
});

// 20. Самый востребованный тип контейнера
router.get('/top-container-type', async (req, res) => {
  const role = req.headers['x-user-role'];
  try {
    const result = await queryAsRole(role, `
      SELECT 
        ctype_code, 
        COUNT(*) AS usage_count 
      FROM Containers 
      GROUP BY ctype_code 
      ORDER BY usage_count DESC 
      LIMIT 1
    `);
    res.json(result.rows);
  } catch (err) { handleAnalyticsError(err, res, role); }
});

// 21. Среднее количество заказов на один рейс
router.get('/avg-orders-per-voyage', async (req, res) => {
  const role = req.headers['x-user-role'];
  try {
    const result = await queryAsRole(role, `
      SELECT 
        ROUND(AVG(order_count), 2) AS avg_orders_per_voyage 
      FROM (
        SELECT 
          v.voyage_id, 
          COUNT(b.booking_id) AS order_count 
        FROM Voyages v 
        JOIN Booking_Legs bl ON v.voyage_id = bl.voyage_id 
        JOIN Bookings b ON bl.booking_id = b.booking_id 
        GROUP BY v.voyage_id
      ) sub
    `);
    res.json(result.rows);
  } catch (err) { handleAnalyticsError(err, res, role); }
});

// 22. Процент загрузки судов (через VIEW)
router.get('/vessel-load', async (req, res) => {
  const role = req.headers['x-user-role'];
  try {
    const result = await queryAsRole(role, `SELECT * FROM v_vessel_utilization`);
    res.json(result.rows);
  } catch (err) { handleAnalyticsError(err, res, role); }
});

// 23. Самый "тяжелый" рейс по суммарному весу контейнеров
router.get('/heaviest-voyage', async (req, res) => {
  const role = req.headers['x-user-role'];
  try {
    const result = await queryAsRole(role, `
      SELECT 
        v.voyage_number, 
        SUM(c.cont_gross_weight) AS total_weight 
      FROM Voyages v 
      JOIN Booking_Legs bl ON v.voyage_id = bl.voyage_id 
      JOIN Bookings b ON bl.booking_id = b.booking_id 
      JOIN Containers c ON b.booking_id = c.booking_id 
      GROUP BY v.voyage_number 
      ORDER BY total_weight DESC 
      LIMIT 1
    `);
    res.json(result.rows);
  } catch (err) { handleAnalyticsError(err, res, role); }
});

// 24. Список судов, не имеющих активных рейсов
router.get('/inactive-vessels', async (req, res) => {
  const role = req.headers['x-user-role'];
  try {
    const result = await queryAsRole(role, `
      SELECT 
        v.vessel_name 
      FROM Vessels v 
      WHERE NOT EXISTS (
        SELECT 1 FROM Voyages voy 
        WHERE voy.vessel_id = v.vessel_id 
        AND voy.voyage_status = 'Active'
      )
    `);
    res.json(result.rows);
  } catch (err) { handleAnalyticsError(err, res, role); }
});

// 25. Динамика выручки по месяцам
router.get('/revenue-by-month', async (req, res) => {
  const role = req.headers['x-user-role'];
  try {
    const result = await queryAsRole(role, `
      SELECT 
        DATE_TRUNC('month', inv_issue_date) AS month, 
        SUM(inv_total) AS revenue 
      FROM Invoices 
      GROUP BY month 
      ORDER BY month
    `);
    res.json(result.rows);
  } catch (err) { handleAnalyticsError(err, res, role); }
});

// 26. Выручка в разрезе классов судов
router.get('/revenue-by-vessel-class', async (req, res) => {
  const role = req.headers['x-user-role'];
  try {
    const result = await queryAsRole(role, `
      SELECT 
        vc.class_name, 
        SUM(i.inv_total) AS revenue 
      FROM Vessel_Classes vc 
      JOIN Vessels v ON vc.class_id = v.class_id 
      JOIN Voyages voy ON v.vessel_id = voy.vessel_id 
      JOIN Booking_Legs bl ON voy.voyage_id = bl.voyage_id 
      JOIN Bookings b ON bl.booking_id = b.booking_id 
      JOIN Invoices i ON b.booking_id = i.booking_id 
      GROUP BY vc.class_name 
      ORDER BY revenue DESC
    `);
    res.json(result.rows);
  } catch (err) { handleAnalyticsError(err, res, role); }
});

// 27. Средняя выручка на один перевезенный контейнер
router.get('/revenue-per-container', async (req, res) => {
  const role = req.headers['x-user-role'];
  try {
    const result = await queryAsRole(role, `
      SELECT 
        ROUND(SUM(i.inv_total) / NULLIF(COUNT(c.cont_id), 0), 2) AS revenue_per_container 
      FROM Containers c 
      JOIN Bookings b ON c.booking_id = b.booking_id 
      JOIN Invoices i ON b.booking_id = i.booking_id
    `);
    res.json(result.rows);
  } catch (err) { handleAnalyticsError(err, res, role); }
});

// 28. Эффективность терминалов (суммарная стоимость обработанных заказов)
router.get('/terminal-efficiency', async (req, res) => {
  const role = req.headers['x-user-role'];
  try {
    const result = await queryAsRole(role, `
      SELECT 
        t.terminal_name, 
        SUM(i.inv_total) AS revenue 
      FROM Terminals t 
      JOIN Voyage_Port_Calls vpc ON t.terminal_id = vpc.terminal_id 
      JOIN Booking_Legs bl ON vpc.voyage_id = bl.voyage_id 
      JOIN Bookings b ON bl.booking_id = b.booking_id 
      JOIN Invoices i ON b.booking_id = i.booking_id 
      GROUP BY t.terminal_name 
      ORDER BY revenue DESC
    `);
    res.json(result.rows);
  } catch (err) { handleAnalyticsError(err, res, role); }
});

// 29. Самые прибыльные направления (между первым и вторым портом захода)
router.get('/profitable-directions', async (req, res) => {
  const role = req.headers['x-user-role'];
  try {
    const result = await queryAsRole(role, `
      SELECT 
        c1.country_name AS origin, 
        c2.country_name AS destination, 
        SUM(i.inv_total) AS revenue 
      FROM Voyage_Port_Calls vpc1 
      JOIN Voyage_Port_Calls vpc2 ON vpc1.voyage_id = vpc2.voyage_id 
      JOIN Ports p1 ON vpc1.port_id = p1.port_id 
      JOIN Ports p2 ON vpc2.port_id = p2.port_id 
      JOIN Countries c1 ON p1.iso_code = c1.iso_code 
      JOIN Countries c2 ON p2.iso_code = c2.iso_code 
      JOIN Booking_Legs bl ON vpc1.voyage_id = bl.voyage_id 
      JOIN Bookings b ON bl.booking_id = b.booking_id 
      JOIN Invoices i ON b.booking_id = i.booking_id 
      WHERE vpc1.call_sequence = 1 
        AND vpc2.call_sequence = 2 
      GROUP BY origin, destination 
      ORDER BY revenue DESC
    `);
    res.json(result.rows);
  } catch (err) { handleAnalyticsError(err, res, role); }
});

// 30. Рейтинг судов по суммарной выручке
router.get('/vessel-ranking', async (req, res) => {
  const role = req.headers['x-user-role'];
  try {
    const result = await queryAsRole(role, `
      SELECT 
        v.vessel_name, 
        SUM(i.inv_total) AS revenue, 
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