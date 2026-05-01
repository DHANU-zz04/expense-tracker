import React, { useState, useEffect, useCallback } from 'react';
import api from '../utils/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { CATEGORIES, PAYMENT_METHODS, formatCurrency, formatDate, getCategoryInfo } from '../utils/constants.js';
import toast from 'react-hot-toast';

const EMPTY_FORM = {
  title: '', amount: '', category: '', type: 'expense',
  date: new Date().toISOString().split('T')[0],
  description: '', paymentMethod: 'Cash', tags: ''
};

export default function Expenses() {
  const { user } = useAuth();
  const currency = user?.currency || 'USD';
  const [expenses, setExpenses] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null); // null | 'add' | 'edit'
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [selected_ids, setSelectedIds] = useState([]);

  const [filters, setFilters] = useState({
    search: '', category: '', type: '', paymentMethod: '',
    startDate: '', endDate: '', minAmount: '', maxAmount: '',
    sortBy: 'date', sortOrder: 'desc', page: 1
  });

  const fetchExpenses = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([k, v]) => { if (v) params.append(k, v); });
      params.set('limit', 15);
      const res = await api.get(`/expenses?${params}`);
      setExpenses(res.data.data);
      setPagination(res.data.pagination);
    } catch {
      toast.error('Failed to load expenses');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { fetchExpenses(); }, [fetchExpenses]);

  const openAdd = () => {
    setForm(EMPTY_FORM);
    setFormErrors({});
    setSelected(null);
    setModal('add');
  };

  const openEdit = (exp) => {
    setSelected(exp);
    setForm({
      title: exp.title,
      amount: exp.amount,
      category: exp.category,
      type: exp.type,
      date: new Date(exp.date).toISOString().split('T')[0],
      description: exp.description || '',
      paymentMethod: exp.paymentMethod || 'Cash',
      tags: (exp.tags || []).join(', ')
    });
    setFormErrors({});
    setModal('edit');
  };

  const validateForm = () => {
    const e = {};
    if (!form.title.trim()) e.title = 'Title is required';
    if (!form.amount || isNaN(form.amount) || Number(form.amount) <= 0) e.amount = 'Valid amount required';
    if (!form.category) e.category = 'Category is required';
    if (!form.date) e.date = 'Date is required';
    setFormErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSave = async () => {
    if (!validateForm()) return;
    setSaving(true);
    try {
      const payload = {
        ...form,
        amount: parseFloat(form.amount),
        tags: form.tags ? form.tags.split(',').map(t => t.trim()).filter(Boolean) : []
      };
      if (modal === 'edit') {
        await api.put(`/expenses/${selected._id}`, payload);
        toast.success('Expense updated');
      } else {
        await api.post('/expenses', payload);
        toast.success('Expense added');
      }
      setModal(null);
      fetchExpenses();
    } catch (err) {
      toast.error(err.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/expenses/${id}`);
      toast.success('Expense deleted');
      setDeleteConfirm(null);
      fetchExpenses();
    } catch {
      toast.error('Failed to delete');
    }
  };

  const handleBulkDelete = async () => {
    if (!selected_ids.length) return;
    try {
      await api.delete('/expenses/bulk/delete', { data: { ids: selected_ids } });
      toast.success(`${selected_ids.length} expenses deleted`);
      setSelectedIds([]);
      fetchExpenses();
    } catch {
      toast.error('Bulk delete failed');
    }
  };

  const toggleSelectAll = () => {
    setSelectedIds(selected_ids.length === expenses.length ? [] : expenses.map(e => e._id));
  };

  const setFilter = (k, v) => setFilters(f => ({ ...f, [k]: v, page: 1 }));

  const exportCSV = () => {
    const headers = ['Title', 'Amount', 'Category', 'Type', 'Date', 'Payment Method', 'Description'];
    const rows = expenses.map(e => [
      `"${e.title}"`, e.amount, e.category, e.type,
      formatDate(e.date), e.paymentMethod, `"${e.description || ''}"`
    ]);
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'expenses.csv'; a.click();
    toast.success('Exported as CSV');
  };

  const f = (field) => (e) => {
    setForm(prev => ({ ...prev, [field]: e.target.value }));
    if (formErrors[field]) setFormErrors(fe => ({ ...fe, [field]: '' }));
  };

  return (
    <div className="page-container">
      {/* Header */}
      <div className="page-header">
        <div className="page-title">
          <h1>💳 Expenses</h1>
          <p>Manage and track all your transactions ({pagination.total} total)</p>
        </div>
        <div className="flex gap-8">
          {selected_ids.length > 0 && (
            <button className="btn btn-danger btn-sm" onClick={handleBulkDelete}>
              🗑 Delete ({selected_ids.length})
            </button>
          )}
          <button className="btn btn-secondary btn-sm" onClick={exportCSV}>⬇ Export CSV</button>
          <button className="btn btn-primary" onClick={openAdd}>+ Add Expense</button>
        </div>
      </div>

      {/* Filters */}
      <div className="filter-bar">
        <div className="search-input-wrapper" style={{ flex: 2 }}>
          <span className="search-icon">🔍</span>
          <input
            className="search-input"
            placeholder="Search expenses..."
            value={filters.search}
            onChange={e => setFilter('search', e.target.value)}
          />
        </div>
        <select className="form-control" style={{ width: 150 }} value={filters.category} onChange={e => setFilter('category', e.target.value)}>
          <option value="">All Categories</option>
          {CATEGORIES.map(c => <option key={c.name} value={c.name}>{c.icon} {c.name}</option>)}
        </select>
        <select className="form-control" style={{ width: 120 }} value={filters.type} onChange={e => setFilter('type', e.target.value)}>
          <option value="">All Types</option>
          <option value="expense">Expense</option>
          <option value="income">Income</option>
        </select>
        <input type="date" className="form-control" style={{ width: 145 }} value={filters.startDate} onChange={e => setFilter('startDate', e.target.value)} />
        <input type="date" className="form-control" style={{ width: 145 }} value={filters.endDate} onChange={e => setFilter('endDate', e.target.value)} />
        <button className="btn btn-ghost btn-sm" onClick={() => setFilters({ search: '', category: '', type: '', paymentMethod: '', startDate: '', endDate: '', minAmount: '', maxAmount: '', sortBy: 'date', sortOrder: 'desc', page: 1 })}>
          ✕ Clear
        </button>
      </div>

      {/* Table */}
      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th><input type="checkbox" checked={selected_ids.length === expenses.length && expenses.length > 0} onChange={toggleSelectAll} /></th>
              <th>Transaction</th>
              <th>Category</th>
              <th>Date</th>
              <th>Payment</th>
              <th>Type</th>
              <th style={{ textAlign: 'right' }}>Amount</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i}>
                  {Array.from({ length: 8 }).map((_, j) => (
                    <td key={j}><div className="skeleton" style={{ height: 16, width: '80%' }} /></td>
                  ))}
                </tr>
              ))
            ) : expenses.length === 0 ? (
              <tr>
                <td colSpan={8}>
                  <div className="empty-state">
                    <div className="empty-state-icon">💳</div>
                    <h3>No expenses found</h3>
                    <p>Try adjusting your filters or add a new expense</p>
                    <button className="btn btn-primary btn-sm" style={{ marginTop: 12 }} onClick={openAdd}>+ Add Expense</button>
                  </div>
                </td>
              </tr>
            ) : expenses.map(exp => {
              const cat = getCategoryInfo(exp.category);
              return (
                <tr key={exp._id} style={{ animationDelay: '0.05s' }}>
                  <td>
                    <input type="checkbox" checked={selected_ids.includes(exp._id)} onChange={e => {
                      setSelectedIds(e.target.checked ? [...selected_ids, exp._id] : selected_ids.filter(id => id !== exp._id));
                    }} />
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{ width: 36, height: 36, borderRadius: 'var(--radius-md)', background: `${cat.color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, flexShrink: 0 }}>
                        {cat.icon}
                      </div>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>{exp.title}</div>
                        {exp.description && <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 180 }}>{exp.description}</div>}
                      </div>
                    </div>
                  </td>
                  <td>
                    <span className="category-chip">
                      <span style={{ width: 7, height: 7, borderRadius: '50%', background: cat.color }} />
                      {exp.category}
                    </span>
                  </td>
                  <td style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', whiteSpace: 'nowrap' }}>{formatDate(exp.date)}</td>
                  <td style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>{exp.paymentMethod}</td>
                  <td>
                    <span className={`badge badge-${exp.type}`}>
                      {exp.type === 'income' ? '↑' : '↓'} {exp.type}
                    </span>
                  </td>
                  <td style={{ textAlign: 'right', fontWeight: 700, color: exp.type === 'income' ? 'var(--success)' : 'var(--danger)', whiteSpace: 'nowrap' }}>
                    {exp.type === 'income' ? '+' : '-'}{formatCurrency(exp.amount, currency)}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button className="btn btn-icon" style={{ width: 30, height: 30, fontSize: 14 }} onClick={() => openEdit(exp)} title="Edit">✏️</button>
                      <button className="btn btn-icon" style={{ width: 30, height: 30, fontSize: 14, color: 'var(--danger)' }} onClick={() => setDeleteConfirm(exp)} title="Delete">🗑</button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {pagination.pages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 20 }}>
          <button className="btn btn-secondary btn-sm" disabled={filters.page <= 1} onClick={() => setFilter('page', filters.page - 1)}>← Prev</button>
          {Array.from({ length: pagination.pages }, (_, i) => i + 1).map(p => (
            <button key={p} className={`btn btn-sm ${filters.page === p ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setFilter('page', p)}>
              {p}
            </button>
          ))}
          <button className="btn btn-secondary btn-sm" disabled={filters.page >= pagination.pages} onClick={() => setFilter('page', filters.page + 1)}>Next →</button>
        </div>
      )}

      {/* Add/Edit Modal */}
      {modal && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setModal(null)}>
          <div className="modal">
            <div className="modal-header">
              <div className="modal-title">{modal === 'add' ? '+ Add Expense' : '✏️ Edit Expense'}</div>
              <button className="modal-close" onClick={() => setModal(null)}>✕</button>
            </div>
            <div className="modal-body">
              {/* Type toggle */}
              <div style={{ display: 'flex', gap: 0, marginBottom: 20, background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)', padding: 4 }}>
                {['expense', 'income'].map(t => (
                  <button key={t} onClick={() => setForm(p => ({ ...p, type: t }))}
                    className="btn"
                    style={{ flex: 1, justifyContent: 'center', borderRadius: 8, padding: '8px 16px',
                      background: form.type === t ? (t === 'income' ? 'var(--success)' : 'var(--danger)') : 'transparent',
                      color: form.type === t ? 'white' : 'var(--text-muted)', fontSize: '0.875rem', fontWeight: 600 }}>
                    {t === 'expense' ? '↓ Expense' : '↑ Income'}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-16">
                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label className="form-label">Title *</label>
                  <input className={`form-control ${formErrors.title ? 'error' : ''}`} placeholder="e.g. Grocery shopping" value={form.title} onChange={f('title')} />
                  {formErrors.title && <div className="form-error">⚠ {formErrors.title}</div>}
                </div>
                <div className="form-group">
                  <label className="form-label">Amount *</label>
                  <div className="input-group">
                    <span className="input-prefix">$</span>
                    <input className={`form-control has-prefix ${formErrors.amount ? 'error' : ''}`} type="number" step="0.01" min="0" placeholder="0.00" value={form.amount} onChange={f('amount')} />
                  </div>
                  {formErrors.amount && <div className="form-error">⚠ {formErrors.amount}</div>}
                </div>
                <div className="form-group">
                  <label className="form-label">Date *</label>
                  <input className={`form-control ${formErrors.date ? 'error' : ''}`} type="date" value={form.date} onChange={f('date')} />
                  {formErrors.date && <div className="form-error">⚠ {formErrors.date}</div>}
                </div>
                <div className="form-group">
                  <label className="form-label">Category *</label>
                  <select className={`form-control ${formErrors.category ? 'error' : ''}`} value={form.category} onChange={f('category')}>
                    <option value="">Select category</option>
                    {CATEGORIES.map(c => <option key={c.name} value={c.name}>{c.icon} {c.name}</option>)}
                  </select>
                  {formErrors.category && <div className="form-error">⚠ {formErrors.category}</div>}
                </div>
                <div className="form-group">
                  <label className="form-label">Payment Method</label>
                  <select className="form-control" value={form.paymentMethod} onChange={f('paymentMethod')}>
                    {PAYMENT_METHODS.map(m => <option key={m} value={m}>{m}</option>)}
                  </select>
                </div>
                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label className="form-label">Description</label>
                  <textarea className="form-control" rows={2} placeholder="Optional notes..." value={form.description} onChange={f('description')} style={{ resize: 'none' }} />
                </div>
                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label className="form-label">Tags (comma separated)</label>
                  <input className="form-control" placeholder="e.g. work, monthly, bills" value={form.tags} onChange={f('tags')} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? <><div className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> Saving...</> : modal === 'add' ? '+ Add' : '✓ Update'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirm Modal */}
      {deleteConfirm && (
        <div className="modal-overlay" onClick={() => setDeleteConfirm(null)}>
          <div className="modal" style={{ maxWidth: 400 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">🗑 Delete Expense</div>
              <button className="modal-close" onClick={() => setDeleteConfirm(null)}>✕</button>
            </div>
            <div className="modal-body">
              <p style={{ color: 'var(--text-secondary)' }}>
                Are you sure you want to delete <strong style={{ color: 'var(--text-primary)' }}>{deleteConfirm.title}</strong>?
                This action cannot be undone.
              </p>
              <div style={{ background: 'var(--danger-bg)', border: '1px solid rgba(255,77,109,0.2)', borderRadius: 'var(--radius-md)', padding: '12px 16px', marginTop: 16 }}>
                <div style={{ color: 'var(--danger)', fontWeight: 700 }}>{formatCurrency(deleteConfirm.amount, currency)}</div>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>{formatDate(deleteConfirm.date)} · {deleteConfirm.category}</div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setDeleteConfirm(null)}>Cancel</button>
              <button className="btn btn-danger" onClick={() => handleDelete(deleteConfirm._id)} style={{ background: 'var(--danger)', color: 'white' }}>
                🗑 Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
