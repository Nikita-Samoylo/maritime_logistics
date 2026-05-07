const express = require('express');
const router = express.Router();
const db = require('../db'); // Импортируем весь объект

// ПРОВЕРКА ИМПОРТА (выведется в терминал при запуске)
if (typeof db.queryAsRole !== 'function') {
  console.error('❌ КРИТИЧЕСКАЯ ОШИБКА: Функция queryAsRole не найдена в объекте db!');
  console.log('Содержимое объекта db:', db);
} else {
  console.log('✅ Функция queryAsRole успешно импортирована в tables.js');
}

const { queryAsRole, pool } = db;

// 1. ПОЛУЧЕНИЕ ДАННЫХ
router.get('/:table', async (req, res) => {
  const { table } = req.params;
  const role = req.headers['x-user-role'] || 'role_analyst';
  try {
    const result = await queryAsRole(role, `SELECT * FROM "${table}"`);
    res.json(result.rows);
  } catch (err) {
    console.error(`Error loading table ${table}:`, err.message);
    if (err.code === '42501') return res.status(403).json({ error: `Доступ запрещен для роли ${role}` });
    res.status(500).json({ error: err.message });
  }
});

// 2. СХЕМА
router.get('/schema/:table', async (req, res) => {
  const { table } = req.params;
  try {
    const result = await pool.query(
      `SELECT column_name, data_type FROM information_schema.columns WHERE table_name = $1 ORDER BY ordinal_position`,
      [table]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. ДОБАВЛЕНИЕ
router.post('/:table', async (req, res) => {
  const { table } = req.params;
  const role = req.headers['x-user-role'];
  const columns = Object.keys(req.body).map(c => `"${c}"`).join(', ');
  const values = Object.values(req.body);
  const placeholders = values.map((_, i) => `$${i + 1}`).join(', ');
  try {
    await queryAsRole(role, `INSERT INTO "${table}" (${columns}) VALUES (${placeholders})`, values);
    res.json({ success: true });
  } catch (err) {
    if (err.code === '42501') return res.status(403).json({ error: "Нет прав на запись" });
    res.status(500).json({ error: err.message });
  }
});

// 4. ОБНОВЛЕНИЕ
router.put('/:table/:idField/:id', async (req, res) => {
  const { table, idField, id } = req.params;
  const role = req.headers['x-user-role'];
  const updates = Object.keys(req.body).map((col, i) => `"${col}" = $${i + 1}`).join(', ');
  const values = Object.values(req.body);
  try {
    await queryAsRole(role, `UPDATE "${table}" SET ${updates} WHERE "${idField}" = $${values.length + 1}`, [...values, id]);
    res.json({ success: true });
  } catch (err) {
    if (err.code === '42501') return res.status(403).json({ error: "Нет прав на изменение" });
    res.status(500).json({ error: err.message });
  }
});

// 5. УДАЛЕНИЕ
router.delete('/:table/:idField/:id', async (req, res) => {
  const { table, idField, id } = req.params;
  const role = req.headers['x-user-role'];
  try {
    await queryAsRole(role, `DELETE FROM "${table}" WHERE "${idField}" = $1`, [id]);
    res.json({ success: true });
  } catch (err) {
    if (err.code === '42501') return res.status(403).json({ error: "Нет прав на удаление" });
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;