const express = require('express');
const router = express.Router();
const { getWaterLogs, addWaterLog, deleteWaterLog } = require('../controllers/waterController');
const { protect } = require('../middleware/auth');

router.route('/').get(protect, getWaterLogs).post(protect, addWaterLog);
router.route('/:id').delete(protect, deleteWaterLog);

module.exports = router;
