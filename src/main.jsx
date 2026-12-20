import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, NavLink, Outlet, Route, Routes, useLocation } from 'react-router';
import { session } from './api';
import Login from './pages/Login';
import { Dashboard, Analytics } from './pages/Stats';
import { Company, Packages, Gallery } from './pages/Content';
import { Bookings, Requests, Reviews } from './pages/Orders';
import Chat from './pages/Chat';
import { Dialog, Icon, Viewer } from './ui';
import './styles.css';

// [path, label, page, outlined icon, filled icon]
const pages = [
  ['/', 'Dashboard', Dashboard, 'dashboard', 'dashboard'],
  ['/company', 'Company Profile', Company, 'storefront', 'storefront'],
  ['/packages', 'Packages', Packages, 'shopping_bag', 'shopping_bag'],
  ['/gallery', 'Gallery', Gallery, 'image', 'image'],
  ['/bookings', 'Bookings', Bookings, 'calendar_today', 'calendar_today'],
  ['/custom-requests', 'Custom Requests', Requests, 'request_quote', 'request_quote'],
  ['/reviews', 'Reviews', Reviews, 'star_border', 'star'],
  ['/chat', 'Chat', Chat, 'chat_bubble_outline', 'chat_bubble'],
  ['/analytics', 'Analytics', Analytics, 'bar_chart', 'bar_chart'],
];

const isMobile = () => window.innerWidth < 800;

function Shell({ onLogout }) {
  const { pathname } = useLocation();
  const [toast, setToast] = useState(null);
  const [dlg, setDlg] = useState(null);
  const [vw, setVw] = useState(null);
  const [hidden, setHidden] = useState(isMobile); // Sidebar starts hidden on mobile
  const show = (msg, error) => {
    const t = { msg, error };
    setToast(t);
    setTimeout(() => setToast((c) => (c === t ? null : c)), 3000);
  };
  const ctx = {
    toast: show,
    confirm: (title) => new Promise((resolve) => setDlg({ title, resolve })),
    view: (urls, i = 0) => setVw({ urls, i }),
  };
  const answer = (v) => { dlg.resolve(v); setDlg(null); };
  return (
    <div className="shell">
      <div className={`side${hidden ? ' off' : ''}`}>
        <nav>
          <div className="brand"><Icon name="celebration" size={18} /><strong>TE Decor Admin</strong></div>
          <div className="links">
            {pages.map(([to, label, , icon, on]) => (
              <NavLink key={to} to={to} end onClick={() => isMobile() && setHidden(true)}>
                {({ isActive }) => <><Icon name={isActive ? on : icon} />{label}</>}
              </NavLink>
            ))}
          </div>
          <button className="out" onClick={onLogout}><Icon name="logout" size={17} />Logout</button>
        </nav>
        <button className="collapse" onClick={() => setHidden(true)} aria-label="Hide sidebar">
          <Icon name="chevron_left" size={20} />
        </button>
      </div>
      {!hidden && <div className="backdrop" onClick={() => setHidden(true)} />}
      {/* "is-chat" lets CSS hide the menu button and title on the mobile chat page */}
      <main className={pathname === '/chat' ? 'is-chat' : ''}>
        {hidden && (
          <div className="topbar">
            <button className="menu" onClick={() => setHidden(false)} aria-label="Show sidebar">
              <Icon name="menu" size={22} />
            </button>
          </div>
        )}
        <Outlet context={ctx} />
      </main>
      {toast && <div role="status" className={toast.error ? 'toast bad' : 'toast'}><Icon name={toast.error ? 'error_outline' : 'check_circle_outline'} />{toast.msg}</div>}
      {dlg && (
        <Dialog title={dlg.title} onClose={() => answer(false)}>
          <p className="muted">This can't be undone.</p>
          <div className="actions">
            <button className="text" onClick={() => answer(false)}>Cancel</button>
            <button className="text danger" onClick={() => answer(true)}>Delete</button>
          </div>
        </Dialog>
      )}
      {vw && <Viewer urls={vw.urls} start={vw.i} onClose={() => setVw(null)} />}
    </div>
  );
}

function App() {
  const [user, setUser] = useState(() => session.get()?.user);
  if (!user) return <Login onLogin={setUser} />;
  return (
    <Routes>
      <Route element={<Shell onLogout={() => { session.clear(); setUser(null); }} />}>
        {pages.map(([path, , C]) => <Route key={path} path={path} element={<C />} />)}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

createRoot(document.getElementById('root')).render(<BrowserRouter><App /></BrowserRouter>);