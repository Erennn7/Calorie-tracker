const FoodLog = require('../models/FoodLog');
const CustomFood = require('../models/CustomFood');

// @desc    Get food logs for a date
// @route   GET /api/food?date=YYYY-MM-DD
// @access  Private
const getFoodLogs = async (req, res) => {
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

    const logs = await FoodLog.find({
      user: req.user._id,
      date: { $gte: startDate, $lte: endDate },
    }).sort({ createdAt: -1 });

    // Group by meal type
    const grouped = {
      breakfast: logs.filter(l => l.mealType === 'breakfast'),
      lunch: logs.filter(l => l.mealType === 'lunch'),
      dinner: logs.filter(l => l.mealType === 'dinner'),
      snack: logs.filter(l => l.mealType === 'snack'),
    };

    const totals = logs.reduce((acc, log) => ({
      calories: acc.calories + log.calories,
      protein: acc.protein + log.protein,
      carbs: acc.carbs + log.carbs,
      fat: acc.fat + log.fat,
    }), { calories: 0, protein: 0, carbs: 0, fat: 0 });

    res.json({ logs, grouped, totals });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Add food log
// @route   POST /api/food
// @access  Private
const addFoodLog = async (req, res) => {
  try {
    const { name, calories, protein, carbs, fat, servingSize, mealType, date } = req.body;

    const foodLog = await FoodLog.create({
      user: req.user._id,
      name,
      calories,
      protein: protein || 0,
      carbs: carbs || 0,
      fat: fat || 0,
      servingSize: servingSize || '1 serving',
      mealType,
      date: date || new Date(),
    });

    // Auto-save to custom foods if saveToMyFoods flag is set or it's a manual entry
    if (req.body.saveToMyFoods !== false) {
      const existingCustom = await CustomFood.findOne({
        user: req.user._id,
        name: { $regex: `^${name}$`, $options: 'i' },
      });

      if (existingCustom) {
        existingCustom.timesUsed += 1;
        existingCustom.lastUsed = new Date();
        await existingCustom.save();
      } else {
        await CustomFood.create({
          user: req.user._id,
          name,
          calories,
          protein: protein || 0,
          carbs: carbs || 0,
          fat: fat || 0,
          servingSize: servingSize || '1 serving',
          category: 'custom',
          ingredients: req.body.ingredients || [],
        });
      }
    }

    res.status(201).json(foodLog);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete food log
// @route   DELETE /api/food/:id
// @access  Private
const deleteFoodLog = async (req, res) => {
  try {
    const foodLog = await FoodLog.findById(req.params.id);

    if (!foodLog) {
      return res.status(404).json({ message: 'Food log not found' });
    }

    if (foodLog.user.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    await foodLog.deleteOne();
    res.json({ message: 'Food log removed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getFoodLogs, addFoodLog, deleteFoodLog };
