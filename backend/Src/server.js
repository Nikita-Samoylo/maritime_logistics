// backend/src/server.js

const express = require('express');
const cors = require('cors');
require('dotenv').config();

const checkRole = require('./middleware/roleCheck');

const tablesRoutes = require('./routes/tables');
const dashboardRoutes = require('./routes/dashboard');
const bookingRoutes = require('./routes/booking');
const analyticsRoutes = require('./routes/analytics');

const app = express();

app.use(cors());
app.use(express.json());

// API маршруты
app.use('/api/tables', checkRole, tablesRoutes);
app.use('/api/analytics', checkRole, analyticsRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/booking', bookingRoutes);

// Проверка сервера
app.get('/', (req, res) => {
  res.send('Maritime Logistics API is running');
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`✅ Backend running on port ${PORT}`);
});