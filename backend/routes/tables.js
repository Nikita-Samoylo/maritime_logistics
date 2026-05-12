const express = require('express');
const router = express.Router();
const { queryAsRole, pool } = require('../db');

//////////////////////////////////////////////////////////
// ✅ GET — универсальный поиск + фильтр + сортировка
//////////////////////////////////////////////////////////

router.get('/:table', async (req, res) => {
  const { table } = req.params;
  const role = req.headers['x-user-role'];

  const {
    search = "",
    sort = "",
    order = "ASC",
    limit = 50,
    offset = 0,
    ...filters
  } = req.query;

  try {
    let query = `SELECT * FROM "${table}"`;
    let conditions = [];
    let values = [];
    let index = 1;

    // ✅ Поиск по текстовым колонкам
    if (search) {
      const columnsResult = await queryAsRole(role, `
        SELECT column_name
        FROM information_schema.columns
        WHERE table_name = $1
          AND data_type IN ('character varying','text')
      `, [table]);

      const searchConditions = columnsResult.rows.map(col => {
        values.push(`%${search}%`);
        return `"${col.column_name}" ILIKE $${index++}`;
      });

      if (searchConditions.length > 0) {
        conditions.push(`(${searchConditions.join(' OR ')})`);
      }
    }

    // ✅ Фильтрация по полям
    Object.entries(filters).forEach(([key, value]) => {
      values.push(value);
      conditions.push(`"${key}" = $${index++}`);
    });

    if (conditions.length > 0) {
      query += ` WHERE ${conditions.join(' AND ')}`;
    }

    // ✅ Сортировка
    if (sort) {
      query += ` ORDER BY "${sort}" ${order === 'DESC' ? 'DESC' : 'ASC'}`;
    }

    // ✅ Пагинация
    query += ` LIMIT ${limit} OFFSET ${offset}`;

    const result = await queryAsRole(role, query, values);
    res.json(result.rows);

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

//////////////////////////////////////////////////////////
// ✅ СХЕМА ТАБЛИЦЫ
//////////////////////////////////////////////////////////

router.get('/schema/:table', async (req, res) => {
  const { table } = req.params;
  try {
    const result = await pool.query(`
      SELECT column_name, data_type
      FROM information_schema.columns
      WHERE table_name = $1
      ORDER BY ordinal_position
    `, [table]);

    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

//////////////////////////////////////////////////////////
// ✅ CREATE
//////////////////////////////////////////////////////////

router.post('/:table', async (req, res) => {
  const { table } = req.params;
  const role = req.headers['x-user-role'];

  const columns = Object.keys(req.body);
  const values = Object.values(req.body);
  const placeholders = columns.map((_, i) => `$${i + 1}`).join(', ');

  try {
    await queryAsRole(
      role,
      `INSERT INTO "${table}" (${columns.map(c => `"${c}"`).join(', ')})
       VALUES (${placeholders})`,
      values
    );

    res.json({ success: true });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

//////////////////////////////////////////////////////////
// ✅ UPDATE
//////////////////////////////////////////////////////////

router.put('/:table/:idField/:id', async (req, res) => {
  const { table, idField, id } = req.params;
  const role = req.headers['x-user-role'];

  const updates = Object.keys(req.body)
    .map((col, i) => `"${col}" = $${i + 1}`)
    .join(', ');

  const values = [...Object.values(req.body), id];

  try {
    await queryAsRole(
      role,
      `UPDATE "${table}" SET ${updates}
       WHERE "${idField}" = $${values.length}`,
      values
    );

    res.json({ success: true });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

//////////////////////////////////////////////////////////
// ✅ DELETE
//////////////////////////////////////////////////////////

router.delete('/:table/:idField/:id', async (req, res) => {
  const { table, idField, id } = req.params;
  const role = req.headers['x-user-role'];

  try {
    await queryAsRole(
      role,
      `DELETE FROM "${table}" WHERE "${idField}" = $1`,
      [id]
    );

    res.json({ success: true });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;