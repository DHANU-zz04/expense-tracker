import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import api from '../utils/api.js';
import { CATEGORIES, formatCurrency, getCategoryInfo, MONTHS } from '../utils/constants.js';
import toast from 'react-hot-toast';

const BUDGET_COLORS = ['#6c47ff','#ff6b6b','#10d9a5','#ffd166','#54a0ff','#f78764','#fd79a8','#5f27cd','#00d2d3'];

export default function Budgets() {
  const { user } = useAuth();
  const currency = user?.currency || 'USD';
  const now = new Date();
  const [budgets, setBudgets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ category: '', amount: '', alertThreshold: 80, color: '#6c47ff' });
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [editing, setEditing] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/budgets?month=${month}&year=${year}`);
      setBudgets(res.data.data);
    } catch {
      toast.error('Failed to load budgets');
    } finally {
      setLoading(false);
    }
  }, [month, year]);

  useEffect(() => { load(); }, [load]);

  const openAdd = () => {
    setEditing(null);
    setForm({ category: '', amount: '', alertThreshold: 80, color: '#6c47ff' });
    setFormErrors({});
    setModal(true);
  };

  const openEdit = (b) => {
    setEditing(b);
    setForm({ category: b.category, amount: b.amount, alertThreshold: b.alertThreshold, color: b.color });
    setFormErrors({});
    setModal(true);
  };

  const validate = () => {
    const e = {};
    if (!form.category) e.category = 'Category required';
    if (!form.amount || isNaN(form.amount) || Number(form.amount) <= 0) e.amount = 'Valid amount required';
    setFormErrors(e);
    return !Object.keys(e).length;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      const payload = { ...form, amount: parseFloat(form.amount), month, year };
      if (editing) {
        await api.put(`/budgets/${editing._id}`, payload);
        toast.success('Budget updated');
      } else {
        await api.post('/budgets', payload);
        toast.success('Budget created');
      }
      setModal(false);
      load();
    } catch (err) {
      toast.error(err.message || 'Failed to save budget');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this budget?')) return;
    try {
      await api.delete(`/budgets/${id}`);
      toast.success('Budget deleted');
      load();
    } catch {
      toast.error('Delete failed');
    }
  };

  const totalBudgeted = budgets.reduce((a, b) => a + b.amount, 0);
  const totalSpent = budgets.reduce((a, b) => a + (b.spent || 0), 0);
  const overBudgetCount = budgets.filter(b => b.isOverBudget).length;

  return (
    <div className="page-container">
      <div className="page-header">
        <div className="page-title">
          <h1>🎯 Budgets</h1>
          <p>Set and monitor your spending limits</p>
        </div>
        <div className="flex gap-8 items-center">
          <select className="form-control" style={{ width: 130 }} value={month} onChange={e => setMonth(Number(e.target.value))}>
            {MONTHS.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
          </select>
          <select className="form-control" style={{ width: 90 }} value={year} onChange={e => setYear(Number(e.target.value))}>
            {[2024, 2025, 2026].map(y => <option key={y}>{y}</option>)}
          </select>
          <button className="btn btn-primary" onClick={openAdd}>+ New Budget</button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-20 mb-24">
        <div className="stat-card purple animate-slide-up">
          <div className="stat-icon purple">🎯</div>
          <div className="stat-value">{formatCurrency(totalBudgeted, currency)}</div>
          <div className="stat-label">Total Budgeted</div>
        </div>
        <div className="stat-card red animate-slide-up stagger-2">
          <div className="stat-icon red">💸</div>
          <div className="stat-value">{formatCurrency(totalSpent, currency)}</div>
          <div className="stat-label">Total Spent</div>
        </div>
        <div className={`stat-card ${overBudgetCount > 0 ? 'orange' : 'green'} animate-slide-up stagger-3`}>
          <div className={`stat-icon ${overBudgetCount > 0 ? 'orange' : 'green'}`}>{overBudgetCount > 0 ? '⚠️' : '✅'}</div>
          <div className="stat-value">{overBudgetCount}</div>
          <div className="stat-label">Over Budget</div>
        </div>
      </div>

      {/* Budget Cards */}
      {loading ? (
        <div className="loading-overlay"><div className="spinner" /></div>
      ) : budgets.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon">🎯</div>
            <h3>No budgets for {MONTHS[month - 1]} {year}</h3>
            <p>Set monthly budgets to keep your spending in check</p>
            <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={openAdd}>+ Create Budget</button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-20">
          {budgets.map((b, i) => {
            const cat = getCategoryInfo(b.category);
            const color = b.isOverBudget ? 'danger' : b.isNearLimit ? 'warning' : 'success';
            const statusText = b.isOverBudget ? `Over by ${formatCurrency(b.spent - b.amount, currency)}` : b.isNearLimit ? `⚠ Near limit (${b.percentage}%)` : `${formatCurrency(b.remaining, currency)} left`;
            const statusColor = b.isOverBudget ? 'var(--danger)' : b.isNearLimit ? 'var(--warning)' : 'var(--success)';

            return (
              <div key={b._id} className={`card animate-slide-up stagger-${(i % 4) + 1}`} style={{ border: b.isOverBudget ? '1px solid rgba(255,77,109,0.3)' : undefined }}>
                <div className="card-header" style={{ marginBottom: 16 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 42, height: 42, borderRadius: 'var(--radius-md)', background: `${b.color}20`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>
                      {cat.icon}
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '1rem' }}>{b.category}</div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Monthly budget</div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button className="btn btn-icon" style={{ width: 30, height: 30, fontSize: 13 }} onClick={() => openEdit(b)}>✏️</button>
                    <button className="btn btn-icon" style={{ width: 30, height: 30, fontSize: 13 }} onClick={() => handleDelete(b._id)}>🗑</button>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                  <div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 2 }}>Spent</div>
                    <div style={{ fontWeight: 800, fontSize: '1.3rem', color: b.isOverBudget ? 'var(--danger)' : 'var(--text-primary)' }}>{formatCurrency(b.spent, currency)}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 2 }}>Budget</div>
                    <div style={{ fontWeight: 700, fontSize: '1.1rem' }}>{formatCurrency(b.amount, currency)}</div>
                  </div>
                </div>

                <div className="progress-bar" style={{ height: 10, marginBottom: 10 }}>
                  <div className={`progress-fill ${color}`} style={{ width: `${b.percentage}%` }} />
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.78rem', fontWeight: 600, color: statusColor }}>{statusText}</span>
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{b.percentage}% used</span>
                </div>

                {b.isNearLimit && !b.isOverBudget && (
                  <div style={{ marginTop: 12, padding: '8px 12px', background: 'var(--warning-bg)', border: '1px solid rgba(255,184,48,0.2)', borderRadius: 'var(--radius-md)', fontSize: '0.78rem', color: 'var(--warning)', display: 'flex', alignItems: 'center', gap: 6 }}>
                    ⚠ You've used {b.percentage}% of your budget
                  </div>
                )}

                {b.isOverBudget && (
                  <div style={{ marginTop: 12, padding: '8px 12px', background: 'var(--danger-bg)', border: '1px solid rgba(255,77,109,0.2)', borderRadius: 'var(--radius-md)', fontSize: '0.78rem', color: 'var(--danger)', display: 'flex', alignItems: 'center', gap: 6 }}>
                    🚨 Budget exceeded by {formatCurrency(b.spent - b.amount, currency)}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Modal */}
      {modal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setModal(false)}>
          <div className="modal" style={{ maxWidth: 460 }}>
            <div className="modal-header">
              <div className="modal-title">{editing ? '✏️ Edit Budget' : '+ New Budget'}</div>
              <button className="modal-close" onClick={() => setModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Category *</label>
                <select className={`form-control ${formErrors.category ? 'error' : ''}`} value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} disabled={!!editing}>
                  <option value="">Select category</option>
                  {CATEGORIES.map(c => <option key={c.name} value={c.name}>{c.icon} {c.name}</option>)}
                </select>
                {formErrors.category && <div className="form-error">⚠ {formErrors.category}</div>}
              </div>
              <div className="form-group">
                <label className="form-label">Monthly Budget Amount *</label>
                <div className="input-group">
                  <span className="input-prefix">$</span>
                  <input className={`form-control has-prefix ${formErrors.amount ? 'error' : ''}`} type="number" step="0.01" min="0" placeholder="0.00" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} />
                </div>
                {formErrors.amount && <div className="form-error">⚠ {formErrors.amount}</div>}
              </div>
              <div className="form-group">
                <label className="form-label">Alert Threshold ({form.alertThreshold}%)</label>
                <input type="range" min={50} max={100} step={5} value={form.alertThreshold}
                  onChange={e => setForm(f => ({ ...f, alertThreshold: Number(e.target.value) }))}
                  style={{ width: '100%', accentColor: 'var(--accent-primary)' }} />
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 4 }}>
                  <span>50%</span><span>Alert at {form.alertThreshold}%</span><span>100%</span>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Color</label>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {BUDGET_COLORS.map(c => (
                    <button key={c} onClick={() => setForm(f => ({ ...f, color: c }))}
                      style={{ width: 28, height: 28, borderRadius: '50%', background: c, border: form.color === c ? '3px solid var(--text-primary)' : '2px solid transparent', cursor: 'pointer', transition: 'all 0.2s', transform: form.color === c ? 'scale(1.2)' : 'scale(1)' }} />
                  ))}
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? <><div className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> Saving...</> : editing ? '✓ Update' : '+ Create'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
