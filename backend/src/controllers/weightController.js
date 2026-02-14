const WeightLog = require('../models/WeightLog');
const User = require('../models/User');

// @desc    Get weight logs
// @route   GET /api/weight?period=week|month|3months
// @access  Private
const getWeightLogs = async (req, res) => {
  try {
    const { period } = req.query;
    let startDate = new Date();

    switch (period) {
      case 'week':
        startDate.setDate(startDate.getDate() - 7);
        break;
      case 'month':
        startDate.setMonth(startDate.getMonth() - 1);
        break;
      case '3months':
        startDate.setMonth(startDate.getMonth() - 3);
        break;
      default:
        startDate.setMonth(startDate.getMonth() - 1);
    }

    const logs = await WeightLog.find({
      user: req.user._id,
      date: { $gte: startDate },
    }).sort({ date: 1 });

    // Calculate stats
    let stats = null;
    if (logs.length > 0) {
      const weights = logs.map(l => l.weight);
      stats = {
        current: weights[weights.length - 1],
        start: weights[0],
        change: Math.round((weights[weights.length - 1] - weights[0]) * 10) / 10,
        min: Math.min(...weights),
        max: Math.max(...weights),
        average: Math.round((weights.reduce((a, b) => a + b, 0) / weights.length) * 10) / 10,
      };
    }

    res.json({ logs, stats });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Add weight log
// @route   POST /api/weight
// @access  Private
const addWeightLog = async (req, res) => {
  try {
    const { weight, date } = req.body;
    const logDate = date ? new Date(date) : new Date();

    // Check if there's already a log for this date
    const startOfDay = new Date(logDate);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(logDate);
    endOfDay.setHours(23, 59, 59, 999);

    let weightLog = await WeightLog.findOne({
      user: req.user._id,
      date: { $gte: startOfDay, $lte: endOfDay },
    });

    if (weightLog) {
      // Update existing log for today
      weightLog.weight = weight;
      await weightLog.save();
    } else {
      weightLog = await WeightLog.create({
        user: req.user._id,
        weight,
        date: logDate,
      });
    }

    // Also update user's weight
    await User.findByIdAndUpdate(req.user._id, { weight });

    res.status(201).json(weightLog);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getWeightLogs, addWeightLog };
