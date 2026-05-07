// backend/server.js
const express = require('express');
const cors = require('cors');
require('dotenv').config();

const checkRole = require('./middleware/roleCheck'); // Импортируем защиту

const tablesRoutes = require('./routes/tables');
const dashboardRoutes = require('./routes/dashboard');
const bookingRoutes = require('./routes/booking');
const analyticsRoutes = require('./routes/analytics');

const app = express();

app.use(cors());
app.use(express.json());

// ПРИМЕНЯЕМ РОЛИ:
app.use('/api/tables', checkRole, tablesRoutes); // Таблицы теперь защищены
app.use('/api/analytics', checkRole, analyticsRoutes); // Аналитика защищена
app.use('/api/dashboard', dashboardRoutes); // Дашборд открыт для всех
app.use('/api/booking', bookingRoutes);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`✅ Backend running on port ${PORT}`);
});