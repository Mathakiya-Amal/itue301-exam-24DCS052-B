import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function NavBar() {
  const { customer, token, role, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const homePath = !token
    ? '/'
    : role === 'admin'
      ? '/admin'
      : role === 'agent'
        ? '/agent'
        : '/my-parcels';

  const navClass = (path) =>
    pathname === path ? 'navbar__link navbar__link--active' : 'navbar__link';

  return (
    <header className="navbar">
      <div className="navbar__inner">
        <Link to={homePath} className="navbar__brand">
          <span className="navbar__logo">SP</span>
          <span>SwiftParcel</span>
        </Link>

        <nav className="navbar__links">
          {!token && (
            <Link to="/" className={navClass('/')}>
              Sign In
            </Link>
          )}

          {token && role === 'admin' && (
            <Link to="/admin" className={navClass('/admin')}>
              Admin Dashboard
            </Link>
          )}

          {token && (role === 'agent' || role === 'admin') && (
            <Link to="/agent" className={navClass('/agent')}>
              Agent Panel
            </Link>
          )}

          {token && (role === 'customer' || role === 'admin') && (
            <>
              <Link to="/book" className={navClass('/book')}>
                Book Parcel
              </Link>
              <Link to="/my-parcels" className={navClass('/my-parcels')}>
                My Parcels
              </Link>
            </>
          )}
        </nav>

        {token && (
          <div className="navbar__user">
            <span className="navbar__user-info">{customer?.name || 'User'}</span>
            <span className={`role-badge role-badge--${role}`}>{role}</span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleLogout}
            >
              Logout
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
