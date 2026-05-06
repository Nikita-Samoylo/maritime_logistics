const express = require('express');
const pool = require('../db');
const router = express.Router();

/* Получить список колонок */
router.get('/schema/:table', async (req, res) => {
  const { table } = req.params;

  const result = await pool.query(`
    SELECT column_name
    FROM information_schema.columns
    WHERE table_name = $1
    ORDER BY ordinal_position
  `, [table]);

  res.json(result.rows);
});

/* Получить данные */
router.get('/:table', async (req, res) => {
  const { table } = req.params;
  const result = await pool.query(`SELECT * FROM ${table}`);
  res.json(result.rows);
});

/* Добавить */
router.post('/:table', async (req, res) => {
  const { table } = req.params;
  const keys = Object.keys(req.body);
  const values = Object.values(req.body);

  const query = `
    INSERT INTO ${table} (${keys.join(',')})
    VALUES (${keys.map((_, i) => `$${i+1}`).join(',')})
  `;

  await pool.query(query, values);
  res.json({ success: true });
});

/* Обновить */
router.put('/:table/:idField/:id', async (req, res) => {
  const { table, idField, id } = req.params;
  const keys = Object.keys(req.body);
  const values = Object.values(req.body);

  const setClause = keys.map((k, i) => `${k}=$${i+1}`).join(',');

  await pool.query(
    `UPDATE ${table} SET ${setClause} WHERE ${idField}=$${keys.length+1}`,
    [...values, id]
  );

  res.json({ success: true });
});

/* Удалить */
router.delete('/:table/:idField/:id', async (req, res) => {
  const { table, idField, id } = req.params;

  await pool.query(
    `DELETE FROM ${table} WHERE ${idField}=$1`,
    [id]
  );

  res.json({ success: true });
});

module.exports = router;