const express = require('express');
const cors = require('cors');
require('dotenv').config();

const tablesRoutes = require('./routes/tables');
const dashboardRoutes = require('./routes/dashboard');
const bookingRoutes = require('./routes/booking');
const analyticsRoutes = require('./routes/analytics'); // ✅ ДОБАВЛЕНО

const app = express();

app.use(cors());
app.use(express.json());

// =====================
// ROUTES
// =====================

app.use('/api/tables', tablesRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/booking', bookingRoutes);
app.use('/api/analytics', analyticsRoutes); // ✅ ДОБАВЛЕНО

// =====================
// SERVER START
// =====================

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`✅ Backend running on port ${PORT}`);
});