import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import toast from 'react-hot-toast';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);

  const validate = () => {
    const e = {};
    if (!form.email) e.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = 'Invalid email';
    if (!form.password) e.password = 'Password is required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      await login(form.email, form.password);
      toast.success('Welcome back! 👋');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const set = (field) => (e) => {
    setForm(f => ({ ...f, [field]: e.target.value }));
    if (errors[field]) setErrors(er => ({ ...er, [field]: '' }));
  };

  return (
    <div className="auth-page">
      <div className="auth-visual">
        <div className="auth-visual-content animate-fade-in">
          <div style={{ fontSize: '3.5rem', marginBottom: 24 }}>💸</div>
          <h1>Take Control of Your Finances</h1>
          <p>Track every penny, understand your spending patterns, and achieve your financial goals with Spendly.</p>
          <div className="auth-features">
            {[
              { icon: '📊', text: 'Real-time analytics & insights' },
              { icon: '🎯', text: 'Smart budget management' },
              { icon: '🔒', text: 'Bank-grade security' },
              { icon: '📱', text: 'Works on all devices' },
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
            <h2>Welcome back</h2>
            <p>Sign in to your Spendly account</p>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input
                type="email"
                className={`form-control ${errors.email ? 'error' : ''}`}
                placeholder="you@example.com"
                value={form.email}
                onChange={set('email')}
                autoComplete="email"
              />
              {errors.email && <div className="form-error">⚠ {errors.email}</div>}
            </div>

            <div className="form-group">
              <label className="form-label">Password</label>
              <div className="input-group">
                <input
                  type={showPass ? 'text' : 'password'}
                  className={`form-control has-suffix ${errors.password ? 'error' : ''}`}
                  placeholder="Enter your password"
                  value={form.password}
                  onChange={set('password')}
                  autoComplete="current-password"
                />
                <span
                  className="input-suffix"
                  onClick={() => setShowPass(s => !s)}
                  style={{ cursor: 'pointer', pointerEvents: 'all', userSelect: 'none' }}
                >
                  {showPass ? '🙈' : '👁'}
                </span>
              </div>
              {errors.password && <div className="form-error">⚠ {errors.password}</div>}
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-lg w-full"
              disabled={loading}
              style={{ justifyContent: 'center', marginTop: 8 }}
            >
              {loading ? (
                <><div className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} /> Signing in...</>
              ) : 'Sign In →'}
            </button>
          </form>

          <div className="auth-divider">
            <span /><p>Don't have an account?</p><span />
          </div>

          <Link to="/register" className="btn btn-secondary btn-lg w-full" style={{ justifyContent: 'center' }}>
            Create Free Account
          </Link>

          <div style={{ marginTop: 20, padding: 16, background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: 8, fontWeight: 600 }}>DEMO CREDENTIALS</p>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Email: demo@spendly.app</p>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Password: demo123</p>
          </div>
        </div>
      </div>
    </div>
  );
}
