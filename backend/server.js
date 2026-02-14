const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const connectDB = require('./src/config/db');
const { errorHandler } = require('./src/middleware/errorHandler');

// Load env vars
dotenv.config();

// Connect to database
connectDB();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', require('./src/routes/authRoutes'));
app.use('/api/food', require('./src/routes/foodRoutes'));
app.use('/api/exercise', require('./src/routes/exerciseRoutes'));
app.use('/api/water', require('./src/routes/waterRoutes'));
app.use('/api/weight', require('./src/routes/weightRoutes'));
app.use('/api/dashboard', require('./src/routes/dashboardRoutes'));
app.use('/api/custom-foods', require('./src/routes/customFoodRoutes'));

// Health check
app.get('/', (req, res) => {
  res.json({ message: 'Arise API is running' });
});

// Error handler
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
