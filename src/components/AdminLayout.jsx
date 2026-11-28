
import { useState } from 'react';
import { NavLink, Navigate, Outlet, useNavigate } from 'react-router-dom';
import Header from './Header.jsx';
import { getUser } from '../auth.js';
import '../admin-layout.css';

const menuItems = [
  { label: 'Products', path: '/admin/products', icon: '▦' },
  { label: 'Products Sold', path: '/admin/products-sold', icon: '▥' },
  { label: 'Orders', path: '/admin/orders', icon: '☷' },
  { label: 'Users', path: '/admin/users', icon: '♙' },
];

export default function AdminLayout() {
  const user = getUser();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!user || user.role !== 'ADMIN') {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="admin-layout">
      <Header />

      <div className="admin-workspace">
        {mobileOpen && (
          <button
            className="admin-mobile-overlay"
            aria-label="Close navigation"
            onClick={() => setMobileOpen(false)}
          />
        )}

        <aside
          className={[
            'admin-sidebar',
            collapsed ? 'admin-sidebar-collapsed' : '',
            mobileOpen ? 'admin-sidebar-mobile-open' : '',
          ].join(' ')}
        >
          <div className="admin-sidebar-top">
            {!collapsed && (
              <span className="admin-sidebar-label">ADMIN MENU</span>
            )}

            <button
              className="admin-sidebar-toggle"
              onClick={() => setCollapsed((value) => !value)}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? '›' : '‹'}
            </button>
          </div>

          <nav className="admin-navigation">
            {menuItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                title={collapsed ? item.label : undefined}
                className={({ isActive }) =>
                  `admin-nav-link ${isActive ? 'admin-nav-active' : ''}`
                }
                onClick={() => setMobileOpen(false)}
              >
                <span className="admin-nav-icon">{item.icon}</span>
                {!collapsed && (
                  <span className="admin-nav-label">{item.label}</span>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="admin-sidebar-bottom">
            <button
              className="admin-store-link"
              title="Back to store"
              onClick={() => navigate('/')}
            >
              <span className="admin-nav-icon">↗</span>
              {!collapsed && <span>Back to Store</span>}
            </button>
          </div>
        </aside>

        <div className="admin-main">
          <button
            className="admin-mobile-menu"
            onClick={() => setMobileOpen(true)}
            aria-label="Open admin navigation"
          >
            ☰
          </button>

          <Outlet />
        </div>
      </div>
    </div>
  );
}
