const express = require('express');
const router = express.Router();
const { getExerciseLogs, addExerciseLog, deleteExerciseLog } = require('../controllers/exerciseController');
const { protect } = require('../middleware/auth');

router.route('/').get(protect, getExerciseLogs).post(protect, addExerciseLog);
router.route('/:id').delete(protect, deleteExerciseLog);

// Exercise database search
router.get('/database/search', protect, (req, res) => {
  const { q } = req.query;
  const exerciseDatabase = require('../data/exerciseDatabase');
  
  if (!q) {
    return res.json(exerciseDatabase.slice(0, 50));
  }

  const results = exerciseDatabase.filter(exercise =>
    exercise.name.toLowerCase().includes(q.toLowerCase())
  );
  
  res.json(results.slice(0, 50));
});

module.exports = router;
