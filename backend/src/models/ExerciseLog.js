const mongoose = require('mongoose');

const exerciseLogSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  name: {
    type: String,
    required: [true, 'Please add an exercise name'],
    trim: true,
  },
  caloriesBurned: {
    type: Number,
    required: [true, 'Please add calories burned'],
    min: 0,
  },
  duration: {
    type: Number, // in minutes
    required: [true, 'Please add duration'],
    min: 1,
  },
  exerciseType: {
    type: String,
    enum: ['cardio', 'strength', 'flexibility', 'sports', 'other'],
    default: 'cardio',
  },
  date: {
    type: Date,
    required: true,
    default: Date.now,
  },
}, {
  timestamps: true,
});

exerciseLogSchema.index({ user: 1, date: 1 });

module.exports = mongoose.model('ExerciseLog', exerciseLogSchema);
