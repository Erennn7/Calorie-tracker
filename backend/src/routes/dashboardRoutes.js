const express = require('express');
const router = express.Router();
const { getDashboard, getWeeklySummary } = require('../controllers/dashboardController');
const { protect } = require('../middleware/auth');

router.get('/', protect, getDashboard);
router.get('/weekly', protect, getWeeklySummary);

module.exports = router;
