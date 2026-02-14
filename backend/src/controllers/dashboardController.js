const FoodLog = require('../models/FoodLog');
const ExerciseLog = require('../models/ExerciseLog');
const WaterLog = require('../models/WaterLog');
const WeightLog = require('../models/WeightLog');
const User = require('../models/User');

// @desc    Get dashboard data for a date
// @route   GET /api/dashboard?date=YYYY-MM-DD
// @access  Private
const getDashboard = async (req, res) => {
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

    const user = await User.findById(req.user._id);

    // Get all data for the date in parallel
    const [foodLogs, exerciseLogs, waterLogs, latestWeight] = await Promise.all([
      FoodLog.find({ user: req.user._id, date: { $gte: startDate, $lte: endDate } }),
      ExerciseLog.find({ user: req.user._id, date: { $gte: startDate, $lte: endDate } }),
      WaterLog.find({ user: req.user._id, date: { $gte: startDate, $lte: endDate } }),
      WeightLog.findOne({ user: req.user._id }).sort({ date: -1 }),
    ]);

    // Calculate food totals
    const foodTotals = foodLogs.reduce((acc, log) => ({
      calories: acc.calories + log.calories,
      protein: acc.protein + log.protein,
      carbs: acc.carbs + log.carbs,
      fat: acc.fat + log.fat,
    }), { calories: 0, protein: 0, carbs: 0, fat: 0 });

    // Calculate exercise totals
    const exerciseTotals = exerciseLogs.reduce((acc, log) => ({
      caloriesBurned: acc.caloriesBurned + log.caloriesBurned,
      duration: acc.duration + log.duration,
    }), { caloriesBurned: 0, duration: 0 });

    // Calculate water total
    const waterTotal = waterLogs.reduce((acc, log) => acc + log.amount, 0);

    // Net calories
    const netCalories = foodTotals.calories - exerciseTotals.caloriesBurned;
    const remainingCalories = user.dailyCalorieTarget - netCalories;

    res.json({
      date: startDate.toISOString().split('T')[0],
      calories: {
        consumed: foodTotals.calories,
        burned: exerciseTotals.caloriesBurned,
        net: netCalories,
        target: user.dailyCalorieTarget,
        remaining: remainingCalories,
      },
      macros: {
        protein: foodTotals.protein,
        carbs: foodTotals.carbs,
        fat: foodTotals.fat,
      },
      exercise: {
        caloriesBurned: exerciseTotals.caloriesBurned,
        duration: exerciseTotals.duration,
        count: exerciseLogs.length,
      },
      water: {
        consumed: waterTotal,
        target: user.dailyWaterTarget,
        remaining: Math.max(0, user.dailyWaterTarget - waterTotal),
      },
      weight: latestWeight ? latestWeight.weight : user.weight,
      streak: user.streak,
      mealsLogged: foodLogs.length,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get weekly summary
// @route   GET /api/dashboard/weekly
// @access  Private
const getWeeklySummary = async (req, res) => {
  try {
    const endDate = new Date();
    endDate.setHours(23, 59, 59, 999);
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 6);
    startDate.setHours(0, 0, 0, 0);

    const [foodLogs, exerciseLogs] = await Promise.all([
      FoodLog.find({ user: req.user._id, date: { $gte: startDate, $lte: endDate } }),
      ExerciseLog.find({ user: req.user._id, date: { $gte: startDate, $lte: endDate } }),
    ]);

    // Build daily breakdown
    const days = [];
    for (let i = 0; i < 7; i++) {
      const day = new Date(startDate);
      day.setDate(day.getDate() + i);
      const dayStr = day.toISOString().split('T')[0];

      const dayFoods = foodLogs.filter(l => l.date.toISOString().split('T')[0] === dayStr);
      const dayExercises = exerciseLogs.filter(l => l.date.toISOString().split('T')[0] === dayStr);

      const consumed = dayFoods.reduce((acc, l) => acc + l.calories, 0);
      const burned = dayExercises.reduce((acc, l) => acc + l.caloriesBurned, 0);

      days.push({
        date: dayStr,
        dayName: day.toLocaleDateString('en-US', { weekday: 'short' }),
        consumed,
        burned,
        net: consumed - burned,
      });
    }

    const totalConsumed = days.reduce((acc, d) => acc + d.consumed, 0);
    const totalBurned = days.reduce((acc, d) => acc + d.burned, 0);

    res.json({
      days,
      averageCalories: Math.round(totalConsumed / 7),
      totalBurned,
      totalConsumed,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getDashboard, getWeeklySummary };
