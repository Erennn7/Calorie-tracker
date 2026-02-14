const ExerciseLog = require('../models/ExerciseLog');

// @desc    Get exercise logs for a date
// @route   GET /api/exercise?date=YYYY-MM-DD
// @access  Private
const getExerciseLogs = async (req, res) => {
  try {
    const { date } = req.query;
    let startDate, endDate;

    if (date) {
      startDate = new Date(date);
      startDate.setHours(0, 0, 0, 0);
      endDate = new Date(date);
      endDate.setHours(23, 59, 59, 999);
    } else {
      startDate = new Date();
      startDate.setHours(0, 0, 0, 0);
      endDate = new Date();
      endDate.setHours(23, 59, 59, 999);
    }

    const logs = await ExerciseLog.find({
      user: req.user._id,
      date: { $gte: startDate, $lte: endDate },
    }).sort({ createdAt: -1 });

    const totals = logs.reduce((acc, log) => ({
      caloriesBurned: acc.caloriesBurned + log.caloriesBurned,
      duration: acc.duration + log.duration,
    }), { caloriesBurned: 0, duration: 0 });

    res.json({ logs, totals });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Add exercise log
// @route   POST /api/exercise
// @access  Private
const addExerciseLog = async (req, res) => {
  try {
    const { name, caloriesBurned, duration, exerciseType, date } = req.body;

    const exerciseLog = await ExerciseLog.create({
      user: req.user._id,
      name,
      caloriesBurned,
      duration,
      exerciseType: exerciseType || 'cardio',
      date: date || new Date(),
    });

    res.status(201).json(exerciseLog);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete exercise log
// @route   DELETE /api/exercise/:id
// @access  Private
const deleteExerciseLog = async (req, res) => {
  try {
    const exerciseLog = await ExerciseLog.findById(req.params.id);

    if (!exerciseLog) {
      return res.status(404).json({ message: 'Exercise log not found' });
    }

    if (exerciseLog.user.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    await exerciseLog.deleteOne();
    res.json({ message: 'Exercise log removed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getExerciseLogs, addExerciseLog, deleteExerciseLog };
