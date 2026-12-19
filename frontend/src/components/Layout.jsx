import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';

const navItems = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/departments', label: 'Departments' },
  { to: '/students', label: 'Students' },
  { to: '/staff', label: 'Staff' },
  { to: '/parents', label: 'Parents' },
];

function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const closeSidebar = () => setSidebarOpen(false);

  return (
    <div className="app-shell">
      {/* Dark backdrop shown behind sidebar on mobile */}
      {sidebarOpen && <div className="sidebar-overlay" onClick={closeSidebar} />}

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-logo">CM</div>
          <div>
            <div className="brand-title">College CMS</div>
            <div className="brand-subtitle">Management System</div>
          </div>
        </div>

        <nav className="nav-list">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `nav-link ${isActive ? 'active' : ''}`
              }
              onClick={closeSidebar}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          API: localhost:3000 (proxied)
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="menu-btn"
              onClick={() => setSidebarOpen((open) => !open)}
              aria-label="Toggle navigation menu"
            >
              &#9776;
            </button>
            <span className="topbar-title">College Management System</span>
          </div>
          <span className="topbar-badge">React + Axios</span>
        </header>

        <main className="content-area">
          {/* Renders the active page (Dashboard, Departments, Students, etc.) */}
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default Layout;