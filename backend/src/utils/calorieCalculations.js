/**
 * Calculate BMR using Mifflin-St Jeor Equation
 * @param {number} weight - Weight in kg
 * @param {number} height - Height in cm
 * @param {number} age - Age in years
 * @param {string} gender - 'male' or 'female'
 * @returns {number} BMR in calories
 */
const calculateBMR = (weight, height, age, gender) => {
  if (gender === 'male') {
    return Math.round(10 * weight + 6.25 * height - 5 * age + 5);
  } else {
    return Math.round(10 * weight + 6.25 * height - 5 * age - 161);
  }
};

/**
 * Activity level multipliers for TDEE calculation
 */
const activityMultipliers = {
  sedentary: 1.2,      // Little or no exercise
  light: 1.375,        // Light exercise 1-3 days/week
  moderate: 1.55,      // Moderate exercise 3-5 days/week
  active: 1.725,       // Hard exercise 6-7 days/week
  very_active: 1.9,    // Very hard exercise, physical job
};

/**
 * Calculate TDEE (Total Daily Energy Expenditure)
 * @param {number} bmr - Basal Metabolic Rate
 * @param {string} activityLevel - Activity level
 * @returns {number} TDEE in calories
 */
const calculateTDEE = (bmr, activityLevel) => {
  const multiplier = activityMultipliers[activityLevel] || 1.55;
  return Math.round(bmr * multiplier);
};

/**
 * Calculate recommended daily calories based on goal
 * @param {number} tdee - Total Daily Energy Expenditure
 * @param {string} goal - 'lose', 'maintain', or 'gain'
 * @param {number} adjustment - Custom calorie adjustment (default 500)
 * @returns {number} Recommended daily calories
 */
const calculateDailyCalories = (tdee, goal, adjustment = 500) => {
  const adj = Math.abs(adjustment) || 500;
  switch (goal) {
    case 'lose':
      return Math.round(tdee - adj);
    case 'gain':
      return Math.round(tdee + adj);
    case 'maintain':
    default:
      return tdee;
  }
};

/**
 * Calculate recommended macros based on daily calories and goal
 * @param {number} dailyCalories - Daily calorie target
 * @param {string} goal - 'lose', 'maintain', or 'gain'
 * @returns {object} Recommended macros in grams
 */
const calculateMacros = (dailyCalories, goal) => {
  let proteinPct, carbsPct, fatPct;

  switch (goal) {
    case 'lose':
      proteinPct = 0.35;
      carbsPct = 0.35;
      fatPct = 0.30;
      break;
    case 'gain':
      proteinPct = 0.30;
      carbsPct = 0.45;
      fatPct = 0.25;
      break;
    case 'maintain':
    default:
      proteinPct = 0.30;
      carbsPct = 0.40;
      fatPct = 0.30;
      break;
  }

  return {
    protein: Math.round((dailyCalories * proteinPct) / 4), // 4 cal per gram
    carbs: Math.round((dailyCalories * carbsPct) / 4),     // 4 cal per gram
    fat: Math.round((dailyCalories * fatPct) / 9),         // 9 cal per gram
  };
};

module.exports = {
  calculateBMR,
  calculateTDEE,
  calculateDailyCalories,
  calculateMacros,
  activityMultipliers,
};
