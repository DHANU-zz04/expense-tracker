import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts';
import { useAuth } from '../context/AuthContext.jsx';
import api from '../utils/api.js';
import { formatCurrency, getCategoryInfo, formatDate, MONTHS } from '../utils/constants.js';

const StatCard = ({ icon, label, value, change, color, delay }) => (
  <div className={`stat-card ${color} animate-slide-up stagger-${delay}`}>
    <div className={`stat-icon ${color}`}>{icon}</div>
    <div className="stat-value">{value}</div>
    <div className="stat-label">{label}</div>
    {change !== undefined && (
      <div className={`stat-change ${change >= 0 ? 'up' : 'down'}`}>
        {change >= 0 ? '↑' : '↓'} {Math.abs(change)}% vs last month
      </div>
    )}
  </div>
);

const CHART_COLORS = ['#6c47ff','#ff6b6b','#10d9a5','#ffd166','#54a0ff','#f78764','#fd79a8','#5f27cd','#00d2d3','#a29bfe'];

const CustomTooltip = ({ active, payload, label, currency }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 10, padding: '10px 14px', boxShadow: 'var(--shadow-md)', fontSize: '0.8rem' }}>
      <p style={{ color: 'var(--text-muted)', marginBottom: 6 }}>{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color, fontWeight: 600 }}>
          {p.name}: {formatCurrency(p.value, currency)}
        </p>
      ))}
    </div>
  );
};

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [analytics, setAnalytics] = useState(null);
  const [recentExpenses, setRecentExpenses] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [loading, setLoading] = useState(true);
  const now = new Date();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [analyticsRes, expensesRes, budgetsRes] = await Promise.all([
        api.get(`/expenses/analytics?period=month&month=${now.getMonth() + 1}&year=${now.getFullYear()}`),
        api.get('/expenses?limit=5&sortBy=date&sortOrder=desc'),
        api.get(`/budgets?month=${now.getMonth() + 1}&year=${now.getFullYear()}`)
      ]);
      setAnalytics(analyticsRes.data.data);
      setRecentExpenses(expensesRes.data.data);
      setBudgets(budgetsRes.data.data);
    } catch (e) {
      // silently fail for demo
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const currency = user?.currency || 'USD';
  const summary = analytics?.summary || {};

  // Build area chart data from daily trend
  const areaData = (() => {
    if (!analytics?.dailyTrend) return [];
    const map = {};
    analytics.dailyTrend.forEach(d => {
      const date = d._id.date;
      if (!map[date]) map[date] = { date, expense: 0, income: 0 };
      map[date][d._id.type] = d.total;
    });
    return Object.values(map).sort((a, b) => a.date.localeCompare(b.date)).map(d => ({
      ...d,
      day: new Date(d.date).getDate()
    }));
  })();

  // Monthly bar chart data
  const monthlyData = (analytics?.monthlyComparison || []).map(d => ({
    month: MONTHS[d._id.month - 1]?.slice(0, 3),
    total: d.total
  }));

  // Pie chart data
  const pieData = (analytics?.categoryBreakdown || []).slice(0, 7).map(c => ({
    name: c._id,
    value: c.total,
    color: getCategoryInfo(c._id).color
  }));

  if (loading) return (
    <div className="page-container">
      <div className="loading-overlay"><div className="spinner" /></div>
    </div>
  );

  return (
    <div className="page-container">
      {/* Header */}
      <div className="page-header">
        <div className="page-title">
          <h1>Good {now.getHours() < 12 ? 'morning' : now.getHours() < 18 ? 'afternoon' : 'evening'}, {user?.name?.split(' ')[0]} 👋</h1>
          <p>{MONTHS[now.getMonth()]} {now.getFullYear()} — Here's your financial overview</p>
        </div>
        <button className="btn btn-primary" onClick={() => navigate('/expenses')}>
          + Add Expense
        </button>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-4 gap-20 mb-24">
        <StatCard icon="💸" label="Total Expenses" value={formatCurrency(summary.totalExpenses, currency)} color="red" delay={1} />
        <StatCard icon="💰" label="Total Income" value={formatCurrency(summary.totalIncome, currency)} color="green" delay={2} />
        <StatCard icon="🏦" label="Net Savings" value={formatCurrency(summary.netSavings, currency)} color="purple" delay={3} />
        <StatCard icon="🧾" label="Transactions" value={summary.transactionCount || 0} color="orange" delay={4} />
      </div>

      {/* Charts Row */}
      <div className="grid gap-20 mb-24" style={{ gridTemplateColumns: '1fr 340px' }}>
        {/* Area Chart */}
        <div className="card animate-slide-up">
          <div className="card-header">
            <div className="card-title">📈 Daily Spending — {MONTHS[now.getMonth()]}</div>
          </div>
          {areaData.length > 0 ? (
            <div className="chart-wrapper">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={areaData} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="expGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#ff4d6d" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#ff4d6d" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="incGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10d9a5" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#10d9a5" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="day" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                  <Tooltip content={<CustomTooltip currency={currency} />} />
                  <Area type="monotone" dataKey="expense" name="Expense" stroke="#ff4d6d" strokeWidth={2} fill="url(#expGrad)" />
                  <Area type="monotone" dataKey="income" name="Income" stroke="#10d9a5" strokeWidth={2} fill="url(#incGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="empty-state" style={{ padding: 40 }}>
              <div className="empty-state-icon">📊</div>
              <p>No data yet. Add some expenses to see your chart!</p>
            </div>
          )}
        </div>

        {/* Pie Chart */}
        <div className="card animate-slide-up stagger-2">
          <div className="card-header">
            <div className="card-title">🍩 By Category</div>
          </div>
          {pieData.length > 0 ? (
            <>
              <div style={{ height: 180 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3} dataKey="value">
                      {pieData.map((entry, i) => (
                        <Cell key={i} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v) => formatCurrency(v, currency)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12 }}>
                {pieData.map((c, i) => {
                  const pct = summary.totalExpenses > 0 ? ((c.value / summary.totalExpenses) * 100).toFixed(1) : 0;
                  return (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.78rem' }}>
                      <div style={{ width: 8, height: 8, borderRadius: '50%', background: c.color, flexShrink: 0 }} />
                      <span style={{ flex: 1, color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{getCategoryInfo(c.name).icon} {c.name}</span>
                      <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{pct}%</span>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="empty-state" style={{ padding: 40 }}>
              <div className="empty-state-icon">🍩</div>
              <p>No category data yet</p>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid gap-20" style={{ gridTemplateColumns: '1fr 1fr' }}>
        {/* Recent Transactions */}
        <div className="card animate-slide-up">
          <div className="card-header">
            <div className="card-title">🕐 Recent Transactions</div>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/expenses')}>View all →</button>
          </div>
          {recentExpenses.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              {recentExpenses.map((exp) => {
                const cat = getCategoryInfo(exp.category);
                return (
                  <div key={exp._id} style={{
                    display: 'flex', alignItems: 'center', gap: 12,
                    padding: '10px 0',
                    borderBottom: '1px solid var(--border)'
                  }}>
                    <div style={{
                      width: 40, height: 40,
                      borderRadius: 'var(--radius-md)',
                      background: `${cat.color}18`,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 18, flexShrink: 0
                    }}>{cat.icon}</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: '0.875rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{exp.title}</div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{formatDate(exp.date)} · {exp.category}</div>
                    </div>
                    <div style={{ fontWeight: 700, fontSize: '0.9rem', color: exp.type === 'income' ? 'var(--success)' : 'var(--danger)', flexShrink: 0 }}>
                      {exp.type === 'income' ? '+' : '-'}{formatCurrency(exp.amount, currency)}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="empty-state">
              <div className="empty-state-icon">💳</div>
              <h3>No transactions yet</h3>
              <p>Add your first expense to get started</p>
              <button className="btn btn-primary btn-sm" style={{ marginTop: 12 }} onClick={() => navigate('/expenses')}>Add Expense</button>
            </div>
          )}
        </div>

        {/* Budget Overview */}
        <div className="card animate-slide-up stagger-2">
          <div className="card-header">
            <div className="card-title">🎯 Budget Status</div>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/budgets')}>Manage →</button>
          </div>
          {budgets.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {budgets.slice(0, 5).map(b => {
                const cat = getCategoryInfo(b.category);
                const color = b.isOverBudget ? 'danger' : b.isNearLimit ? 'warning' : 'success';
                return (
                  <div key={b._id}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontSize: 16 }}>{cat.icon}</span>
                        <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>{b.category}</span>
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        <span style={{ fontWeight: 700, color: b.isOverBudget ? 'var(--danger)' : 'var(--text-primary)' }}>
                          {formatCurrency(b.spent, currency)}
                        </span>
                        {' / '}{formatCurrency(b.amount, currency)}
                      </div>
                    </div>
                    <div className="progress-bar">
                      <div className={`progress-fill ${color}`} style={{ width: `${b.percentage}%` }} />
                    </div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: 4, textAlign: 'right' }}>
                      {b.isOverBudget ? '⚠ Over budget!' : `${b.percentage}% used`}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="empty-state">
              <div className="empty-state-icon">🎯</div>
              <h3>No budgets set</h3>
              <p>Create budgets to track your spending limits</p>
              <button className="btn btn-primary btn-sm" style={{ marginTop: 12 }} onClick={() => navigate('/budgets')}>Set Budget</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
