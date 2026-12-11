import { NavLink, useNavigate } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import './Sidebar.css';

// Minimalist thin-line atelier emblem (matches public/favicon.svg)
const BrandMark = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 32 32" fill="none" aria-hidden="true">
    <polygon
      points="16,3 28,16 16,29 4,16"
      stroke="currentColor"
      strokeWidth="1.25"
      strokeLinejoin="round"
    />
    <polygon
      points="16,9.5 21.5,16 16,22.5 10.5,16"
      stroke="currentColor"
      strokeWidth="1"
      strokeLinejoin="round"
      strokeOpacity="0.65"
    />
  </svg>
);

const BASE = import.meta.env.BASE_URL;

const Sidebar = () => {
  const navigate = useNavigate();
  const { t } = useAppContext();

  const navItems = [
    { to: '/', label: t.nav.home, icon: `${BASE}icons/nav-home.png` },
    { to: '/hair', label: t.nav.hair, icon: `${BASE}icons/nav-hair.png` },
    { to: '/face', label: t.nav.face, icon: `${BASE}icons/nav-face.png` },
    { to: '/body', label: t.nav.body, icon: `${BASE}icons/nav-body.png` },
    { to: '/purchases', label: t.nav.other, icon: `${BASE}icons/nav-other.png` },
    { to: '/settings', label: t.nav.settings, icon: `${BASE}icons/nav-settings.png` },
  ];

  return (
    <aside className="sidebar">
      <button type="button" className="sidebar-logo" onClick={() => navigate('/')} aria-label={t.nav.goHome}>
        <BrandMark />
      </button>
      <nav className="sidebar-nav" aria-label="Main navigation">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            title={item.label}
          >
            <img src={item.icon} alt="" className="nav-icon-img" aria-hidden="true" />
            <span className="nav-label">{item.label}</span>
          </NavLink>
        ))}
      </nav>
    </aside>
  );
};

export default Sidebar;
