const User = require('../models/User');
const generateToken = require('../utils/generateToken');
const { calculateBMR, calculateTDEE, calculateDailyCalories, calculateMacros } = require('../utils/calorieCalculations');

// @desc    Register user
// @route   POST /api/auth/register
// @access  Public
const register = async (req, res) => {
  try {
    const { name, email, password, age, height, weight, gender, activityLevel, goal, calorieAdjustment } = req.body;

    // Check if user exists
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ message: 'User already exists' });
    }

    // Calculate daily calorie target if profile info provided
    const adjustment = calorieAdjustment || 500;
    let dailyCalorieTarget = 2000;
    if (age && height && weight && gender) {
      const bmr = calculateBMR(weight, height, age, gender);
      const tdee = calculateTDEE(bmr, activityLevel || 'moderate');
      dailyCalorieTarget = calculateDailyCalories(tdee, goal || 'maintain', adjustment);
    }

    const user = await User.create({
      name,
      email,
      password,
      age,
      height,
      weight,
      gender,
      activityLevel: activityLevel || 'moderate',
      goal: goal || 'maintain',
      dailyCalorieTarget,
      calorieAdjustment: adjustment,
    });

    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      age: user.age,
      height: user.height,
      weight: user.weight,
      gender: user.gender,
      activityLevel: user.activityLevel,
      goal: user.goal,
      dailyCalorieTarget: user.dailyCalorieTarget,
      calorieAdjustment: user.calorieAdjustment,
      dailyWaterTarget: user.dailyWaterTarget,
      streak: user.streak,
      achievements: user.achievements,
      darkMode: user.darkMode,
      token: generateToken(user._id),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Check for user & include password for comparison
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // Update streak
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const lastLog = user.streak.lastLogDate ? new Date(user.streak.lastLogDate) : null;
    
    if (lastLog) {
      lastLog.setHours(0, 0, 0, 0);
      const diffDays = Math.floor((today - lastLog) / (1000 * 60 * 60 * 24));
      
      if (diffDays === 1) {
        user.streak.current += 1;
        if (user.streak.current > user.streak.longest) {
          user.streak.longest = user.streak.current;
        }
      } else if (diffDays > 1) {
        user.streak.current = 1;
      }
    } else {
      user.streak.current = 1;
    }
    
    user.streak.lastLogDate = today;
    await user.save();

    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      age: user.age,
      height: user.height,
      weight: user.weight,
      gender: user.gender,
      activityLevel: user.activityLevel,
      goal: user.goal,
      dailyCalorieTarget: user.dailyCalorieTarget,
      dailyWaterTarget: user.dailyWaterTarget,
      streak: user.streak,
      achievements: user.achievements,
      darkMode: user.darkMode,
      token: generateToken(user._id),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get current user profile
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    
    const bmr = calculateBMR(user.weight, user.height, user.age, user.gender);
    const tdee = calculateTDEE(bmr, user.activityLevel);
    const macros = calculateMacros(user.dailyCalorieTarget, user.goal);

    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      age: user.age,
      height: user.height,
      weight: user.weight,
      gender: user.gender,
      activityLevel: user.activityLevel,
      goal: user.goal,
      dailyCalorieTarget: user.dailyCalorieTarget,
      dailyWaterTarget: user.dailyWaterTarget,
      streak: user.streak,
      achievements: user.achievements,
      darkMode: user.darkMode,
      notificationsEnabled: user.notificationsEnabled,
      bmr,
      tdee,
      recommendedMacros: macros,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update user profile
// @route   PUT /api/auth/profile
// @access  Private
const updateProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const { name, age, height, weight, gender, activityLevel, goal, calorieAdjustment, dailyWaterTarget, darkMode, notificationsEnabled } = req.body;

    if (name) user.name = name;
    if (age) user.age = age;
    if (height) user.height = height;
    if (weight) user.weight = weight;
    if (gender) user.gender = gender;
    if (activityLevel) user.activityLevel = activityLevel;
    if (goal) user.goal = goal;
    if (calorieAdjustment !== undefined) user.calorieAdjustment = calorieAdjustment;
    if (dailyWaterTarget) user.dailyWaterTarget = dailyWaterTarget;
    if (darkMode !== undefined) user.darkMode = darkMode;
    if (notificationsEnabled !== undefined) user.notificationsEnabled = notificationsEnabled;

    // Recalculate daily calorie target if profile info changed
    if (user.age && user.height && user.weight && user.gender) {
      const bmr = calculateBMR(user.weight, user.height, user.age, user.gender);
      const tdee = calculateTDEE(bmr, user.activityLevel);
      user.dailyCalorieTarget = calculateDailyCalories(tdee, user.goal, user.calorieAdjustment);
    }

    const updatedUser = await user.save();
    const macros = calculateMacros(updatedUser.dailyCalorieTarget, updatedUser.goal);

    res.json({
      _id: updatedUser._id,
      name: updatedUser.name,
      email: updatedUser.email,
      age: updatedUser.age,
      height: updatedUser.height,
      weight: updatedUser.weight,
      gender: updatedUser.gender,
      activityLevel: updatedUser.activityLevel,
      goal: updatedUser.goal,
      dailyCalorieTarget: updatedUser.dailyCalorieTarget,
      dailyWaterTarget: updatedUser.dailyWaterTarget,
      streak: updatedUser.streak,
      achievements: updatedUser.achievements,
      darkMode: updatedUser.darkMode,
      notificationsEnabled: updatedUser.notificationsEnabled,
      recommendedMacros: macros,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { register, login, getMe, updateProfile };
