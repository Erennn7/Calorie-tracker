const express = require('express');
const router = express.Router();
const { getWeightLogs, addWeightLog } = require('../controllers/weightController');
const { protect } = require('../middleware/auth');

router.route('/').get(protect, getWeightLogs).post(protect, addWeightLog);

module.exports = router;
