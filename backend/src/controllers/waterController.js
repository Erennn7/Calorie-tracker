const WaterLog = require('../models/WaterLog');

// @desc    Get water logs for a date
// @route   GET /api/water?date=YYYY-MM-DD
// @access  Private
const getWaterLogs = async (req, res) => {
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

    const logs = await WaterLog.find({
      user: req.user._id,
      date: { $gte: startDate, $lte: endDate },
    }).sort({ createdAt: -1 });

    const total = logs.reduce((acc, log) => acc + log.amount, 0);

    res.json({ logs, total });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Add water log
// @route   POST /api/water
// @access  Private
const addWaterLog = async (req, res) => {
  try {
    const { amount, date } = req.body;

    const waterLog = await WaterLog.create({
      user: req.user._id,
      amount,
      date: date || new Date(),
    });

    res.status(201).json(waterLog);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete water log
// @route   DELETE /api/water/:id
// @access  Private
const deleteWaterLog = async (req, res) => {
  try {
    const waterLog = await WaterLog.findById(req.params.id);

    if (!waterLog) {
      return res.status(404).json({ message: 'Water log not found' });
    }

    if (waterLog.user.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    await waterLog.deleteOne();
    res.json({ message: 'Water log removed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getWaterLogs, addWaterLog, deleteWaterLog };
