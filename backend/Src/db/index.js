const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  port: process.env.DB_PORT,
});

const queryAsRole = async (role, sql, params = []) => {
  const client = await pool.connect();
  try {
    const validRoles = ['role_admin', 'role_logistics', 'role_sales', 'role_port_agent', 'role_analyst'];
    const targetRole = validRoles.includes(role) ? role : 'role_analyst';

    await client.query(`SET ROLE ${targetRole}`);
    const res = await client.query(sql, params);
    await client.query('RESET ROLE');
    return res;
  } catch (err) {
    await client.query('RESET ROLE').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
};

// Экспортируем как ОБЪЕКТ, содержащий две функции
module.exports = { 
  pool, 
  queryAsRole 
};