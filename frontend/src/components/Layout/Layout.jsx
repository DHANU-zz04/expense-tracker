import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';

const NAV_ITEMS = [
  { path: '/dashboard', icon: '⊞', label: 'Dashboard' },
  { path: '/expenses', icon: '💳', label: 'Expenses' },
  { path: '/analytics', icon: '📊', label: 'Analytics' },
  { path: '/budgets', icon: '🎯', label: 'Budgets' },
  { path: '/settings', icon: '⚙️', label: 'Settings' },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const initials = user?.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'U';

  return (
    <div className="app-layout">
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          style={{
            position: 'fixed', inset: 0,
            background: 'rgba(0,0,0,0.6)',
            backdropFilter: 'blur(4px)',
            zIndex: 99
          }}
        />
      )}

      {/* Sidebar */}
      <aside className={`sidebar ${mobileOpen ? 'mobile-open' : ''}`}>
        <div className="sidebar-logo">
          <div className="logo-icon">💸</div>
          <div>
            <div className="logo-text">Spendly</div>
            <div className="logo-tagline">Smart Tracker</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section-label">Main</div>
          {NAV_ITEMS.slice(0, 4).map(item => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              onClick={() => setMobileOpen(false)}
            >
              <span className="nav-icon">{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}

          <div className="nav-section-label" style={{ marginTop: 16 }}>Account</div>
          {NAV_ITEMS.slice(4).map(item => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              onClick={() => setMobileOpen(false)}
            >
              <span className="nav-icon">{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}

          {/* Theme toggle inside nav */}
          <div
            className="nav-item"
            onClick={toggleTheme}
            style={{ marginTop: 8, cursor: 'pointer' }}
          >
            <span className="nav-icon">{theme === 'dark' ? '☀️' : '🌙'}</span>
            <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
          </div>
        </nav>

        <div className="sidebar-footer">
          <div className="user-card" onClick={() => { navigate('/settings'); setMobileOpen(false); }}>
            <div className="user-avatar">{initials}</div>
            <div className="user-info">
              <div className="user-name">{user?.name}</div>
              <div className="user-email">{user?.email}</div>
            </div>
          </div>
          <button
            className="btn btn-ghost w-full"
            onClick={logout}
            style={{ marginTop: 8, color: 'rgba(255,77,109,0.8)', justifyContent: 'center', fontSize: '0.8rem' }}
          >
            <span>🚪</span> Sign Out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="main-content">
        {/* Mobile header */}
        <div style={{
          display: 'none',
          position: 'sticky', top: 0, zIndex: 50,
          background: 'var(--bg-secondary)',
          borderBottom: '1px solid var(--border)',
          padding: '0 16px',
          height: 60,
          alignItems: 'center',
          justifyContent: 'space-between'
        }} className="mobile-header">
          <button
            className="btn-icon btn"
            onClick={() => setMobileOpen(true)}
            style={{ border: 'none' }}
          >
            ☰
          </button>
          <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.1rem' }}>
            💸 Spendly
          </div>
          <div className="user-avatar" style={{ width: 32, height: 32, fontSize: '0.75rem' }}>{initials}</div>
        </div>

        <Outlet />
      </main>

      <style>{`
        @media (max-width: 1024px) {
          .mobile-header { display: flex !important; }
        }
      `}</style>
    </div>
  );
}
