import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { CURRENCIES } from '../utils/constants.js';
import toast from 'react-hot-toast';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '', currency: 'USD' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Name is required';
    else if (form.name.length < 2) e.name = 'Name too short';
    if (!form.email) e.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = 'Invalid email';
    if (!form.password) e.password = 'Password is required';
    else if (form.password.length < 6) e.password = 'At least 6 characters';
    if (form.password !== form.confirm) e.confirm = 'Passwords do not match';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      await register(form.name, form.email, form.password, form.currency);
      toast.success('Account created! Welcome to Spendly 🎉');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const set = (field) => (e) => {
    setForm(f => ({ ...f, [field]: e.target.value }));
    if (errors[field]) setErrors(er => ({ ...er, [field]: '' }));
  };

  const strength = (() => {
    const p = form.password;
    if (!p) return 0;
    let s = 0;
    if (p.length >= 6) s++;
    if (p.length >= 10) s++;
    if (/[A-Z]/.test(p)) s++;
    if (/[0-9]/.test(p)) s++;
    if (/[^A-Za-z0-9]/.test(p)) s++;
    return s;
  })();

  const strengthLabel = ['', 'Weak', 'Fair', 'Good', 'Strong', 'Very Strong'][strength];
  const strengthColor = ['', '#ff4d6d', '#ffb830', '#3b8eff', '#10d9a5', '#10d9a5'][strength];

  return (
    <div className="auth-page">
      <div className="auth-visual">
        <div className="auth-visual-content animate-fade-in">
          <div style={{ fontSize: '3.5rem', marginBottom: 24 }}>🎯</div>
          <h1>Start Your Financial Journey Today</h1>
          <p>Join thousands of users who manage their money smarter with Spendly's intelligent expense tracking.</p>
          <div className="auth-features">
            {[
              { icon: '✨', text: 'Free forever — no credit card needed' },
              { icon: '📈', text: 'Visual spending reports & trends' },
              { icon: '🔔', text: 'Budget alerts & notifications' },
              { icon: '🌍', text: 'Multi-currency support' },
            ].map((f, i) => (
              <div className="auth-feature" key={i}>
                <div className="auth-feature-icon">{f.icon}</div>
                <span>{f.text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="auth-form-section">
        <div className="auth-form-wrapper animate-slide-up">
          <div className="auth-header">
            <h2>Create your account</h2>
            <p>Start tracking your expenses for free</p>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input
                type="text"
                className={`form-control ${errors.name ? 'error' : ''}`}
                placeholder="John Doe"
                value={form.name}
                onChange={set('name')}
              />
              {errors.name && <div className="form-error">⚠ {errors.name}</div>}
            </div>

            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input
                type="email"
                className={`form-control ${errors.email ? 'error' : ''}`}
                placeholder="you@example.com"
                value={form.email}
                onChange={set('email')}
              />
              {errors.email && <div className="form-error">⚠ {errors.email}</div>}
            </div>

            <div className="form-group">
              <label className="form-label">Currency</label>
              <select className="form-control" value={form.currency} onChange={set('currency')}>
                {CURRENCIES.map(c => (
                  <option key={c.code} value={c.code}>{c.symbol} {c.name} ({c.code})</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Password</label>
              <div className="input-group">
                <input
                  type={showPass ? 'text' : 'password'}
                  className={`form-control has-suffix ${errors.password ? 'error' : ''}`}
                  placeholder="Min. 6 characters"
                  value={form.password}
                  onChange={set('password')}
                />
                <span className="input-suffix" onClick={() => setShowPass(s => !s)} style={{ cursor: 'pointer', pointerEvents: 'all' }}>
                  {showPass ? '🙈' : '👁'}
                </span>
              </div>
              {form.password && (
                <div style={{ marginTop: 8 }}>
                  <div style={{ display: 'flex', gap: 4, marginBottom: 4 }}>
                    {[1,2,3,4,5].map(i => (
                      <div key={i} style={{ flex: 1, height: 4, borderRadius: 4, background: i <= strength ? strengthColor : 'var(--bg-tertiary)', transition: 'all 0.3s' }} />
                    ))}
                  </div>
                  <span style={{ fontSize: '0.72rem', color: strengthColor, fontWeight: 600 }}>{strengthLabel}</span>
                </div>
              )}
              {errors.password && <div className="form-error">⚠ {errors.password}</div>}
            </div>

            <div className="form-group">
              <label className="form-label">Confirm Password</label>
              <input
                type={showPass ? 'text' : 'password'}
                className={`form-control ${errors.confirm ? 'error' : ''}`}
                placeholder="Repeat your password"
                value={form.confirm}
                onChange={set('confirm')}
              />
              {errors.confirm && <div className="form-error">⚠ {errors.confirm}</div>}
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-lg w-full"
              disabled={loading}
              style={{ justifyContent: 'center', marginTop: 8 }}
            >
              {loading ? (
                <><div className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} /> Creating account...</>
              ) : 'Create Account →'}
            </button>
          </form>

          <div className="auth-divider">
            <span /><p>Already have an account?</p><span />
          </div>
          <Link to="/login" className="btn btn-secondary btn-lg w-full" style={{ justifyContent: 'center' }}>
            Sign In Instead
          </Link>
        </div>
      </div>
    </div>
  );
}
