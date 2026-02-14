const mongoose = require('mongoose');

const weightLogSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  weight: {
    type: Number, // in kg
    required: [true, 'Please add weight'],
    min: 20,
    max: 500,
  },
  date: {
    type: Date,
    required: true,
    default: Date.now,
  },
}, {
  timestamps: true,
});

weightLogSchema.index({ user: 1, date: 1 });

module.exports = mongoose.model('WeightLog', weightLogSchema);
