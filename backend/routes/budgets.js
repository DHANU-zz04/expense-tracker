const express = require('express');
const router = express.Router();
const Budget = require('../models/Budget');
const Expense = require('../models/Expense');
const auth = require('../middleware/auth');

// @route  GET /api/budgets
router.get('/', auth, async (req, res) => {
  try {
    const { month = new Date().getMonth() + 1, year = new Date().getFullYear() } = req.query;
    const budgets = await Budget.find({ user: req.user._id, month: parseInt(month), year: parseInt(year) });

    // Calculate spending for each budget
    const budgetsWithSpending = await Promise.all(budgets.map(async (budget) => {
      const startDate = new Date(year, month - 1, 1);
      const endDate = new Date(year, month, 0, 23, 59, 59);
      
      const spending = await Expense.aggregate([
        {
          $match: {
            user: req.user._id,
            category: budget.category,
            type: 'expense',
            date: { $gte: startDate, $lte: endDate }
          }
        },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]);

      const spent = spending[0]?.total || 0;
      const percentage = budget.amount > 0 ? (spent / budget.amount) * 100 : 0;

      return {
        ...budget.toObject(),
        spent,
        remaining: Math.max(0, budget.amount - spent),
        percentage: Math.min(100, Math.round(percentage)),
        isOverBudget: spent > budget.amount,
        isNearLimit: percentage >= budget.alertThreshold && percentage < 100
      };
    }));

    res.json({ success: true, data: budgetsWithSpending });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route  POST /api/budgets
router.post('/', auth, async (req, res) => {
  try {
    const { category, amount, period, month, year, alertThreshold, color } = req.body;
    
    const existing = await Budget.findOne({
      user: req.user._id, category,
      month: month || new Date().getMonth() + 1,
      year: year || new Date().getFullYear()
    });

    if (existing) {
      existing.amount = amount;
      if (alertThreshold) existing.alertThreshold = alertThreshold;
      if (color) existing.color = color;
      await existing.save();
      return res.json({ success: true, message: 'Budget updated', data: existing });
    }

    const budget = await Budget.create({
      user: req.user._id, category, amount,
      period: period || 'monthly',
      month: month || new Date().getMonth() + 1,
      year: year || new Date().getFullYear(),
      alertThreshold: alertThreshold || 80,
      color: color || '#6366f1'
    });

    res.status(201).json({ success: true, message: 'Budget created', data: budget });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route  PUT /api/budgets/:id
router.put('/:id', auth, async (req, res) => {
  try {
    const budget = await Budget.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      req.body,
      { new: true }
    );
    if (!budget) return res.status(404).json({ success: false, message: 'Budget not found' });
    res.json({ success: true, data: budget });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route  DELETE /api/budgets/:id
router.delete('/:id', auth, async (req, res) => {
  try {
    const budget = await Budget.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!budget) return res.status(404).json({ success: false, message: 'Budget not found' });
    res.json({ success: true, message: 'Budget deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
