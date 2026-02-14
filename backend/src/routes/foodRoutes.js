const express = require('express');
const router = express.Router();
const { getFoodLogs, addFoodLog, deleteFoodLog } = require('../controllers/foodController');
const { protect } = require('../middleware/auth');

router.route('/').get(protect, getFoodLogs).post(protect, addFoodLog);
router.route('/:id').delete(protect, deleteFoodLog);

// Food database search
router.get('/database/search', protect, (req, res) => {
  const { q } = req.query;
  const foodDatabase = require('../data/foodDatabase');
  
  if (!q) {
    return res.json(foodDatabase.slice(0, 50));
  }

  const results = foodDatabase.filter(food =>
    food.name.toLowerCase().includes(q.toLowerCase())
  );
  
  res.json(results.slice(0, 50));
});

module.exports = router;
