const mongoose = require('mongoose');

const customFoodSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  name: {
    type: String,
    required: [true, 'Please add a food name'],
    trim: true,
  },
  calories: {
    type: Number,
    required: [true, 'Please add calories'],
    min: 0,
  },
  protein: {
    type: Number,
    default: 0,
    min: 0,
  },
  carbs: {
    type: Number,
    default: 0,
    min: 0,
  },
  fat: {
    type: Number,
    default: 0,
    min: 0,
  },
  servingSize: {
    type: String,
    default: '1 serving',
  },
  category: {
    type: String,
    default: 'custom',
  },
  // Store individual ingredients for recipes
  ingredients: [{
    name: String,
    amount: String,
    calories: Number,
    protein: Number,
    carbs: Number,
    fat: Number,
  }],
  timesUsed: {
    type: Number,
    default: 1,
  },
  lastUsed: {
    type: Date,
    default: Date.now,
  },
}, {
  timestamps: true,
});

customFoodSchema.index({ user: 1, name: 1 });

module.exports = mongoose.model('CustomFood', customFoodSchema);
