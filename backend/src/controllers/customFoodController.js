const CustomFood = require('../models/CustomFood');

// @desc    Get user's custom foods (My Foods)
// @route   GET /api/custom-foods?q=search
// @access  Private
const getCustomFoods = async (req, res) => {
  try {
    const { q } = req.query;
    let query = { user: req.user._id };

    if (q) {
      query.name = { $regex: q, $options: 'i' };
    }

    const foods = await CustomFood.find(query)
      .sort({ timesUsed: -1, lastUsed: -1 })
      .limit(50);

    res.json(foods);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Add or update a custom food
// @route   POST /api/custom-foods
// @access  Private
const addCustomFood = async (req, res) => {
  try {
    const { name, calories, protein, carbs, fat, servingSize, category, ingredients } = req.body;

    // Check if food with same name already exists for this user
    let existingFood = await CustomFood.findOne({
      user: req.user._id,
      name: { $regex: `^${name}$`, $options: 'i' },
    });

    if (existingFood) {
      // Update existing custom food
      existingFood.calories = calories;
      existingFood.protein = protein || 0;
      existingFood.carbs = carbs || 0;
      existingFood.fat = fat || 0;
      existingFood.servingSize = servingSize || existingFood.servingSize;
      existingFood.category = category || existingFood.category;
      if (ingredients) existingFood.ingredients = ingredients;
      existingFood.timesUsed += 1;
      existingFood.lastUsed = new Date();
      await existingFood.save();
      return res.json(existingFood);
    }

    // Create new custom food
    const customFood = await CustomFood.create({
      user: req.user._id,
      name,
      calories,
      protein: protein || 0,
      carbs: carbs || 0,
      fat: fat || 0,
      servingSize: servingSize || '1 serving',
      category: category || 'custom',
      ingredients: ingredients || [],
    });

    res.status(201).json(customFood);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete a custom food
// @route   DELETE /api/custom-foods/:id
// @access  Private
const deleteCustomFood = async (req, res) => {
  try {
    const food = await CustomFood.findById(req.params.id);

    if (!food) {
      return res.status(404).json({ message: 'Custom food not found' });
    }

    if (food.user.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    await food.deleteOne();
    res.json({ message: 'Custom food removed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Increment usage count when user selects a custom food
// @route   PUT /api/custom-foods/:id/use
// @access  Private
const useCustomFood = async (req, res) => {
  try {
    const food = await CustomFood.findById(req.params.id);

    if (!food || food.user.toString() !== req.user._id.toString()) {
      return res.status(404).json({ message: 'Custom food not found' });
    }

    food.timesUsed += 1;
    food.lastUsed = new Date();
    await food.save();

    res.json(food);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getCustomFoods, addCustomFood, deleteCustomFood, useCustomFood };
