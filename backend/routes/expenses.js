const express = require('express');
const router = express.Router();
const { body, query, validationResult } = require('express-validator');
const Expense = require('../models/Expense');
const auth = require('../middleware/auth');

// @route  GET /api/expenses
router.get('/', auth, async (req, res) => {
  try {
    const {
      page = 1, limit = 20, category, type,
      startDate, endDate, minAmount, maxAmount,
      search, sortBy = 'date', sortOrder = 'desc',
      paymentMethod
    } = req.query;

    const filter = { user: req.user._id };
    if (category && category !== 'all') filter.category = category;
    if (type && type !== 'all') filter.type = type;
    if (paymentMethod) filter.paymentMethod = paymentMethod;
    if (startDate || endDate) {
      filter.date = {};
      if (startDate) filter.date.$gte = new Date(startDate);
      if (endDate) filter.date.$lte = new Date(endDate);
    }
    if (minAmount || maxAmount) {
      filter.amount = {};
      if (minAmount) filter.amount.$gte = parseFloat(minAmount);
      if (maxAmount) filter.amount.$lte = parseFloat(maxAmount);
    }
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    const sort = { [sortBy]: sortOrder === 'desc' ? -1 : 1 };
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [expenses, total] = await Promise.all([
      Expense.find(filter).sort(sort).skip(skip).limit(parseInt(limit)),
      Expense.countDocuments(filter)
    ]);

    res.json({
      success: true,
      data: expenses,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route  POST /api/expenses
router.post('/', auth, [
  body('title').trim().notEmpty().withMessage('Title is required'),
  body('amount').isFloat({ min: 0.01 }).withMessage('Valid amount required'),
  body('category').notEmpty().withMessage('Category is required'),
  body('date').isISO8601().withMessage('Valid date required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const expense = await Expense.create({ ...req.body, user: req.user._id });
    res.status(201).json({ success: true, message: 'Expense created', data: expense });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route  GET /api/expenses/analytics
router.get('/analytics', auth, async (req, res) => {
  try {
    const { period = 'month', year = new Date().getFullYear(), month = new Date().getMonth() + 1 } = req.query;
    const userId = req.user._id;

    let startDate, endDate;
    if (period === 'month') {
      startDate = new Date(year, month - 1, 1);
      endDate = new Date(year, month, 0, 23, 59, 59);
    } else if (period === 'year') {
      startDate = new Date(year, 0, 1);
      endDate = new Date(year, 11, 31, 23, 59, 59);
    } else if (period === 'week') {
      const now = new Date();
      startDate = new Date(now.setDate(now.getDate() - now.getDay()));
      endDate = new Date(now.setDate(now.getDate() - now.getDay() + 6));
    }

    const baseFilter = { user: userId, date: { $gte: startDate, $lte: endDate } };

    // Category breakdown
    const categoryData = await Expense.aggregate([
      { $match: { ...baseFilter, type: 'expense' } },
      { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
      { $sort: { total: -1 } }
    ]);

    // Daily trend
    const dailyTrend = await Expense.aggregate([
      { $match: baseFilter },
      {
        $group: {
          _id: {
            date: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
            type: '$type'
          },
          total: { $sum: '$amount' }
        }
      },
      { $sort: { '_id.date': 1 } }
    ]);

    // Monthly comparison (last 6 months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
    const monthlyData = await Expense.aggregate([
      { $match: { user: userId, date: { $gte: sixMonthsAgo }, type: 'expense' } },
      {
        $group: {
          _id: { month: { $month: '$date' }, year: { $year: '$date' } },
          total: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    // Summary stats
    const [expenseTotal, incomeTotal, expenseCount] = await Promise.all([
      Expense.aggregate([{ $match: { ...baseFilter, type: 'expense' } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
      Expense.aggregate([{ $match: { ...baseFilter, type: 'income' } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
      Expense.countDocuments({ ...baseFilter, type: 'expense' })
    ]);

    const totalExpenses = expenseTotal[0]?.total || 0;
    const totalIncome = incomeTotal[0]?.total || 0;

    res.json({
      success: true,
      data: {
        summary: {
          totalExpenses,
          totalIncome,
          netSavings: totalIncome - totalExpenses,
          transactionCount: expenseCount,
          avgExpense: expenseCount > 0 ? totalExpenses / expenseCount : 0
        },
        categoryBreakdown: categoryData,
        dailyTrend,
        monthlyComparison: monthlyData
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route  GET /api/expenses/:id
router.get('/:id', auth, async (req, res) => {
  try {
    const expense = await Expense.findOne({ _id: req.params.id, user: req.user._id });
    if (!expense) return res.status(404).json({ success: false, message: 'Expense not found' });
    res.json({ success: true, data: expense });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route  PUT /api/expenses/:id
router.put('/:id', auth, [
  body('amount').optional().isFloat({ min: 0.01 }),
  body('date').optional().isISO8601()
], async (req, res) => {
  try {
    const expense = await Expense.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      req.body,
      { new: true, runValidators: true }
    );
    if (!expense) return res.status(404).json({ success: false, message: 'Expense not found' });
    res.json({ success: true, message: 'Expense updated', data: expense });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route  DELETE /api/expenses/:id
router.delete('/:id', auth, async (req, res) => {
  try {
    const expense = await Expense.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!expense) return res.status(404).json({ success: false, message: 'Expense not found' });
    res.json({ success: true, message: 'Expense deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route  DELETE /api/expenses/bulk/delete
router.delete('/bulk/delete', auth, async (req, res) => {
  try {
    const { ids } = req.body;
    const result = await Expense.deleteMany({ _id: { $in: ids }, user: req.user._id });
    res.json({ success: true, message: `${result.deletedCount} expenses deleted` });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
