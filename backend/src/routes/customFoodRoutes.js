const express = require('express');
const router = express.Router();
const { getCustomFoods, addCustomFood, deleteCustomFood, useCustomFood } = require('../controllers/customFoodController');
const { protect } = require('../middleware/auth');

router.route('/').get(protect, getCustomFoods).post(protect, addCustomFood);
router.route('/:id').delete(protect, deleteCustomFood);
router.route('/:id/use').put(protect, useCustomFood);

module.exports = router;
