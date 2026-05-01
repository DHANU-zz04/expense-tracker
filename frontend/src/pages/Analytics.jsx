import React, { useState, useEffect, useCallback } from 'react';
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend, PieChart, Pie, Cell, RadarChart, Radar,
  PolarGrid, PolarAngleAxis, PolarRadiusAxis
} from 'recharts';
import { useAuth } from '../context/AuthContext.jsx';
import api from '../utils/api.js';
import { formatCurrency, getCategoryInfo, MONTHS } from '../utils/constants.js';

const CHART_COLORS = ['#6c47ff','#ff6b6b','#10d9a5','#ffd166','#54a0ff','#f78764','#fd79a8','#5f27cd','#00d2d3','#a29bfe'];

const ChartTooltip = ({ active, payload, label, currency }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 10, padding: '10px 14px', boxShadow: 'var(--shadow-md)', fontSize: '0.8rem' }}>
      <p style={{ color: 'var(--text-muted)', marginBottom: 6 }}>{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color || p.fill, fontWeight: 600 }}>
          {p.name}: {typeof p.value === 'number' && p.value > 100 ? formatCurrency(p.value, currency) : p.value}
        </p>
      ))}
    </div>
  );
};

export default function Analytics() {
  const { user } = useAuth();
  const currency = user?.currency || 'USD';
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('month');
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/expenses/analytics?period=${period}&month=${month}&year=${year}`);
      setData(res.data.data);
    } catch {
      // handle
    } finally {
      setLoading(false);
    }
  }, [period, month, year]);

  useEffect(() => { fetchAnalytics(); }, [fetchAnalytics]);

  const summary = data?.summary || {};

  const monthlyChartData = (data?.monthlyComparison || []).map(d => ({
    month: MONTHS[d._id.month - 1]?.slice(0, 3),
    total: Math.round(d.total),
    count: d.count
  }));

  const categoryData = (data?.categoryBreakdown || []).map((c, i) => ({
    name: c._id.length > 12 ? c._id.slice(0, 12) + '…' : c._id,
    fullName: c._id,
    value: Math.round(c.total),
    count: c.count,
    color: getCategoryInfo(c._id).color || CHART_COLORS[i % CHART_COLORS.length]
  }));

  const radarData = categoryData.slice(0, 8).map(c => ({
    category: c.name,
    amount: c.value
  }));

  const dailyData = (() => {
    if (!data?.dailyTrend) return [];
    const map = {};
    data.dailyTrend.forEach(d => {
      const date = d._id.date;
      if (!map[date]) map[date] = { date, expense: 0, income: 0 };
      map[date][d._id.type] = d.total;
    });
    return Object.values(map).sort((a, b) => a.date.localeCompare(b.date)).map(d => ({
      ...d,
      day: new Date(d.date).getDate(),
      net: (d.income || 0) - (d.expense || 0)
    }));
  })();

  return (
    <div className="page-container">
      {/* Header */}
      <div className="page-header">
        <div className="page-title">
          <h1>📊 Analytics</h1>
          <p>Deep insights into your financial patterns</p>
        </div>
        <div className="flex gap-8 items-center flex-wrap">
          <div style={{ display: 'flex', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
            {['month', 'year'].map(p => (
              <button key={p} onClick={() => setPeriod(p)}
                style={{ padding: '8px 16px', background: period === p ? 'var(--accent-primary)' : 'transparent', color: period === p ? 'white' : 'var(--text-secondary)', border: 'none', cursor: 'pointer', fontFamily: 'var(--font-body)', fontWeight: 600, fontSize: '0.8rem', transition: 'all 0.2s' }}>
                {p === 'month' ? 'Monthly' : 'Yearly'}
              </button>
            ))}
          </div>
          {period === 'month' && (
            <select className="form-control" style={{ width: 130 }} value={month} onChange={e => setMonth(Number(e.target.value))}>
              {MONTHS.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
            </select>
          )}
          <select className="form-control" style={{ width: 100 }} value={year} onChange={e => setYear(Number(e.target.value))}>
            {[2022, 2023, 2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="loading-overlay"><div className="spinner" /></div>
      ) : (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-4 gap-20 mb-24">
            {[
              { icon: '💸', label: 'Total Spent', value: formatCurrency(summary.totalExpenses, currency), color: 'red' },
              { icon: '💰', label: 'Total Income', value: formatCurrency(summary.totalIncome, currency), color: 'green' },
              { icon: '🏦', label: 'Net Savings', value: formatCurrency(summary.netSavings, currency), color: summary.netSavings >= 0 ? 'green' : 'red' },
              { icon: '📊', label: 'Avg / Transaction', value: formatCurrency(summary.avgExpense, currency), color: 'purple' },
            ].map((s, i) => (
              <div className={`stat-card ${s.color} animate-slide-up stagger-${i + 1}`} key={i}>
                <div className={`stat-icon ${s.color}`}>{s.icon}</div>
                <div className="stat-value" style={{ fontSize: '1.4rem' }}>{s.value}</div>
                <div className="stat-label">{s.label}</div>
              </div>
            ))}
          </div>

          {/* Charts Row 1 */}
          <div className="grid gap-20 mb-20" style={{ gridTemplateColumns: '1fr 1fr' }}>
            {/* Monthly Bar Chart */}
            <div className="card animate-slide-up">
              <div className="card-header">
                <div className="card-title">📅 Monthly Trend (Last 6 Months)</div>
              </div>
              <div className="chart-wrapper">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlyChartData} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                    <Tooltip content={<ChartTooltip currency={currency} />} />
                    <Bar dataKey="total" name="Total Spent" fill="var(--accent-primary)" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Daily Line Chart */}
            <div className="card animate-slide-up stagger-2">
              <div className="card-header">
                <div className="card-title">📈 Daily Flow</div>
              </div>
              <div className="chart-wrapper">
                {dailyData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={dailyData} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                      <XAxis dataKey="day" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                      <Tooltip content={<ChartTooltip currency={currency} />} />
                      <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: '0.75rem' }} />
                      <Line type="monotone" dataKey="expense" name="Expense" stroke="#ff4d6d" strokeWidth={2.5} dot={false} />
                      <Line type="monotone" dataKey="income" name="Income" stroke="#10d9a5" strokeWidth={2.5} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="empty-state"><div className="empty-state-icon">📈</div><p>No daily data for this period</p></div>
                )}
              </div>
            </div>
          </div>

          {/* Charts Row 2 */}
          <div className="grid gap-20 mb-20" style={{ gridTemplateColumns: '1fr 1fr' }}>
            {/* Pie Chart */}
            <div className="card animate-slide-up">
              <div className="card-header">
                <div className="card-title">🍩 Category Breakdown</div>
              </div>
              {categoryData.length > 0 ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
                  <div style={{ flex: 1, height: 240 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={categoryData} cx="50%" cy="50%" innerRadius={55} outerRadius={95} paddingAngle={2} dataKey="value">
                          {categoryData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                        </Pie>
                        <Tooltip formatter={v => formatCurrency(v, currency)} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div style={{ width: 180 }}>
                    {categoryData.slice(0, 7).map((c, i) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                        <div style={{ width: 10, height: 10, borderRadius: '50%', background: c.color, flexShrink: 0 }} />
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {getCategoryInfo(c.fullName).icon} {c.name}
                        </span>
                        <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                          {summary.totalExpenses > 0 ? ((c.value / summary.totalExpenses) * 100).toFixed(0) : 0}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="empty-state"><div className="empty-state-icon">🍩</div><p>No data for this period</p></div>
              )}
            </div>

            {/* Radar Chart */}
            <div className="card animate-slide-up stagger-2">
              <div className="card-header">
                <div className="card-title">🕸 Spending Radar</div>
              </div>
              {radarData.length > 0 ? (
                <div style={{ height: 260 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={radarData}>
                      <PolarGrid stroke="var(--border)" />
                      <PolarAngleAxis dataKey="category" tick={{ fontSize: 10, fill: 'var(--text-muted)' }} />
                      <PolarRadiusAxis tick={{ fontSize: 9, fill: 'var(--text-muted)' }} />
                      <Radar name="Spending" dataKey="amount" stroke="var(--accent-primary)" fill="var(--accent-primary)" fillOpacity={0.25} />
                      <Tooltip formatter={v => formatCurrency(v, currency)} />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="empty-state"><div className="empty-state-icon">🕸</div><p>No data for this period</p></div>
              )}
            </div>
          </div>

          {/* Category Table */}
          {categoryData.length > 0 && (
            <div className="card animate-slide-up">
              <div className="card-header">
                <div className="card-title">📋 Category Details</div>
              </div>
              <div className="table-container" style={{ border: 'none' }}>
                <table>
                  <thead>
                    <tr>
                      <th>Category</th>
                      <th>Transactions</th>
                      <th>Total Spent</th>
                      <th>% of Budget</th>
                      <th>Visual</th>
                    </tr>
                  </thead>
                  <tbody>
                    {categoryData.map((c, i) => {
                      const pct = summary.totalExpenses > 0 ? (c.value / summary.totalExpenses) * 100 : 0;
                      const cat = getCategoryInfo(c.fullName);
                      return (
                        <tr key={i}>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                              <div style={{ width: 32, height: 32, borderRadius: 8, background: `${c.color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14 }}>{cat.icon}</div>
                              <span style={{ fontWeight: 600 }}>{c.fullName}</span>
                            </div>
                          </td>
                          <td>{c.count}</td>
                          <td style={{ fontWeight: 700, color: 'var(--danger)' }}>{formatCurrency(c.value, currency)}</td>
                          <td style={{ fontWeight: 600 }}>{pct.toFixed(1)}%</td>
                          <td style={{ width: 200 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                              <div className="progress-bar" style={{ flex: 1 }}>
                                <div className="progress-fill" style={{ width: `${pct}%`, background: c.color }} />
                              </div>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
