const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please add a name'],
    trim: true,
    maxlength: 50,
  },
  email: {
    type: String,
    required: [true, 'Please add an email'],
    unique: true,
    lowercase: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please add a valid email'],
  },
  password: {
    type: String,
    required: [true, 'Please add a password'],
    minlength: 6,
    select: false,
  },
  age: {
    type: Number,
    min: 10,
    max: 120,
  },
  height: {
    type: Number, // in cm
    min: 50,
    max: 300,
  },
  weight: {
    type: Number, // in kg
    min: 20,
    max: 500,
  },
  gender: {
    type: String,
    enum: ['male', 'female'],
  },
  activityLevel: {
    type: String,
    enum: ['sedentary', 'light', 'moderate', 'active', 'very_active'],
    default: 'moderate',
  },
  goal: {
    type: String,
    enum: ['lose', 'maintain', 'gain'],
    default: 'maintain',
  },
  dailyCalorieTarget: {
    type: Number,
    default: 2000,
  },
  calorieAdjustment: {
    type: Number,
    default: 500,
    min: 0,
    max: 2000,
  },
  dailyWaterTarget: {
    type: Number,
    default: 2500, // ml
  },
  activeRoadmap: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Roadmap',
    default: null,
  },
  streak: {
    current: { type: Number, default: 0 },
    longest: { type: Number, default: 0 },
    lastLogDate: { type: Date, default: null },
  },
  achievements: [{
    name: String,
    unlockedAt: Date,
  }],
  darkMode: {
    type: Boolean,
    default: false,
  },
  notificationsEnabled: {
    type: Boolean,
    default: true,
  },
}, {
  timestamps: true,
});

// Hash password before saving
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) {
    next();
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Match user entered password to hashed password in database
userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
