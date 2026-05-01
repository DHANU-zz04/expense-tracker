import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { CURRENCIES } from '../utils/constants.js';
import api from '../utils/api.js';
import toast from 'react-hot-toast';

export default function Settings() {
  const { user, updateUser } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [profile, setProfile] = useState({ name: user?.name || '', currency: user?.currency || 'USD', monthlyBudget: user?.monthlyBudget || '' });
  const [passwords, setPasswords] = useState({ current: '', new: '', confirm: '' });
  const [notifs, setNotifs] = useState({ budgetAlert: user?.notifications?.budgetAlert ?? true, budgetThreshold: user?.notifications?.budgetThreshold || 80 });
  const [saving, setSaving] = useState(false);
  const [savingPw, setSavingPw] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [tab, setTab] = useState('profile');

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateUser({ ...profile, notifications: notifs });
      toast.success('Profile updated ✓');
    } catch (err) {
      toast.error(err.message || 'Update failed');
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (passwords.new !== passwords.confirm) { toast.error('Passwords do not match'); return; }
    if (passwords.new.length < 6) { toast.error('Password too short'); return; }
    setSavingPw(true);
    try {
      await api.put('/auth/change-password', { currentPassword: passwords.current, newPassword: passwords.new });
      toast.success('Password changed ✓');
      setPasswords({ current: '', new: '', confirm: '' });
    } catch (err) {
      toast.error(err.message || 'Failed to change password');
    } finally {
      setSavingPw(false);
    }
  };

  const initials = user?.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'U';

  const TABS = [
    { id: 'profile', icon: '👤', label: 'Profile' },
    { id: 'security', icon: '🔒', label: 'Security' },
    { id: 'preferences', icon: '🎨', label: 'Preferences' },
    { id: 'notifications', icon: '🔔', label: 'Notifications' },
  ];

  return (
    <div className="page-container">
      <div className="page-header">
        <div className="page-title">
          <h1>⚙️ Settings</h1>
          <p>Manage your account preferences</p>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 24, alignItems: 'flex-start' }}>
        {/* Sidebar Tabs */}
        <div className="card" style={{ width: 220, flexShrink: 0, padding: 12 }}>
          {/* User Preview */}
          <div style={{ textAlign: 'center', padding: '16px 12px 20px', borderBottom: '1px solid var(--border)', marginBottom: 8 }}>
            <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'linear-gradient(135deg, var(--accent-primary), #ff6b9d)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.4rem', fontWeight: 700, color: 'white', margin: '0 auto 10px' }}>
              {initials}
            </div>
            <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{user?.name}</div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user?.email}</div>
          </div>
          {TABS.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', borderRadius: 'var(--radius-md)', background: tab === t.id ? 'rgba(108,71,255,0.1)' : 'transparent', color: tab === t.id ? 'var(--accent-primary)' : 'var(--text-secondary)', border: 'none', cursor: 'pointer', fontFamily: 'var(--font-body)', fontWeight: tab === t.id ? 600 : 500, fontSize: '0.875rem', marginBottom: 2, transition: 'all 0.2s', textAlign: 'left' }}>
              <span>{t.icon}</span> {t.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div style={{ flex: 1 }}>
          {tab === 'profile' && (
            <div className="card animate-fade-in">
              <div className="card-header"><div className="card-title">👤 Profile Information</div></div>
              <form onSubmit={handleProfileSave}>
                <div className="grid grid-cols-2 gap-16">
                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">Full Name</label>
                    <input className="form-control" value={profile.name} onChange={e => setProfile(p => ({ ...p, name: e.target.value }))} placeholder="Your full name" />
                  </div>
                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">Email Address</label>
                    <input className="form-control" value={user?.email} disabled style={{ opacity: 0.6, cursor: 'not-allowed' }} />
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 4 }}>Email cannot be changed</div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Default Currency</label>
                    <select className="form-control" value={profile.currency} onChange={e => setProfile(p => ({ ...p, currency: e.target.value }))}>
                      {CURRENCIES.map(c => <option key={c.code} value={c.code}>{c.symbol} {c.name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Monthly Budget Limit</label>
                    <div className="input-group">
                      <span className="input-prefix">$</span>
                      <input className="form-control has-prefix" type="number" step="0.01" min="0" placeholder="0.00" value={profile.monthlyBudget} onChange={e => setProfile(p => ({ ...p, monthlyBudget: e.target.value }))} />
                    </div>
                  </div>
                </div>
                <button type="submit" className="btn btn-primary" disabled={saving} style={{ marginTop: 8 }}>
                  {saving ? <><div className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> Saving...</> : '✓ Save Changes'}
                </button>
              </form>
            </div>
          )}

          {tab === 'security' && (
            <div className="card animate-fade-in">
              <div className="card-header"><div className="card-title">🔒 Change Password</div></div>
              <form onSubmit={handlePasswordChange}>
                <div className="form-group">
                  <label className="form-label">Current Password</label>
                  <div className="input-group">
                    <input className="form-control has-suffix" type={showPw ? 'text' : 'password'} placeholder="Current password" value={passwords.current} onChange={e => setPasswords(p => ({ ...p, current: e.target.value }))} />
                    <span className="input-suffix" onClick={() => setShowPw(s => !s)} style={{ cursor: 'pointer', pointerEvents: 'all' }}>{showPw ? '🙈' : '👁'}</span>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">New Password</label>
                  <input className="form-control" type={showPw ? 'text' : 'password'} placeholder="Min. 6 characters" value={passwords.new} onChange={e => setPasswords(p => ({ ...p, new: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Confirm New Password</label>
                  <input className="form-control" type={showPw ? 'text' : 'password'} placeholder="Repeat new password" value={passwords.confirm} onChange={e => setPasswords(p => ({ ...p, confirm: e.target.value }))} />
                </div>
                <button type="submit" className="btn btn-primary" disabled={savingPw}>
                  {savingPw ? <><div className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> Updating...</> : '🔑 Change Password'}
                </button>
              </form>
              <div style={{ marginTop: 32, paddingTop: 24, borderTop: '1px solid var(--border)' }}>
                <div style={{ fontWeight: 600, marginBottom: 8, color: 'var(--danger)' }}>Danger Zone</div>
                <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: 12 }}>Once you delete your account, all data is permanently removed.</p>
                <button className="btn btn-danger" style={{ background: 'var(--danger)', color: 'white' }} onClick={() => toast.error('Account deletion requires email confirmation')}>
                  🗑 Delete Account
                </button>
              </div>
            </div>
          )}

          {tab === 'preferences' && (
            <div className="card animate-fade-in">
              <div className="card-header"><div className="card-title">🎨 Appearance</div></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 0', borderBottom: '1px solid var(--border)' }}>
                <div>
                  <div style={{ fontWeight: 600, marginBottom: 4 }}>Theme</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Currently: {theme === 'dark' ? '🌙 Dark mode' : '☀️ Light mode'}</div>
                </div>
                <label className="toggle-switch">
                  <input type="checkbox" checked={theme === 'dark'} onChange={toggleTheme} />
                  <span className="toggle-slider" />
                </label>
              </div>
              <div style={{ padding: '16px 0' }}>
                <div style={{ fontWeight: 600, marginBottom: 8 }}>Color Accent</div>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  {['#6c47ff', '#3b8eff', '#10d9a5', '#ff6b6b', '#ffd166', '#fd79a8'].map(color => (
                    <div key={color} style={{ width: 36, height: 36, borderRadius: '50%', background: color, cursor: 'pointer', border: color === '#6c47ff' ? '3px solid var(--text-primary)' : '2px solid transparent', transition: 'transform 0.2s' }}
                      onClick={() => toast.success('Theme customization coming soon!')} />
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'notifications' && (
            <div className="card animate-fade-in">
              <div className="card-header"><div className="card-title">🔔 Notification Settings</div></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 0', borderBottom: '1px solid var(--border)' }}>
                <div>
                  <div style={{ fontWeight: 600, marginBottom: 4 }}>Budget Alerts</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Get notified when approaching budget limits</div>
                </div>
                <label className="toggle-switch">
                  <input type="checkbox" checked={notifs.budgetAlert} onChange={e => setNotifs(n => ({ ...n, budgetAlert: e.target.checked }))} />
                  <span className="toggle-slider" />
                </label>
              </div>
              {notifs.budgetAlert && (
                <div style={{ padding: '16px 0' }}>
                  <label className="form-label">Alert Threshold: {notifs.budgetThreshold}%</label>
                  <input type="range" min={50} max={100} step={5} value={notifs.budgetThreshold}
                    onChange={e => setNotifs(n => ({ ...n, budgetThreshold: Number(e.target.value) }))}
                    style={{ width: '100%', accentColor: 'var(--accent-primary)', marginBottom: 4 }} />
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                    <span>50%</span><span>Alert at {notifs.budgetThreshold}%</span><span>100%</span>
                  </div>
                </div>
              )}
              <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={handleProfileSave} disabled={saving}>
                {saving ? 'Saving...' : '✓ Save Preferences'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
