import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function NavBar() {
  const { customer, token, role, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="navbar">
      <div className="navbar__inner">
        <Link to={token ? '/my-parcels' : '/'} className="navbar__brand">
          SwiftParcel
        </Link>

        <nav className="navbar__links">
          {!token && (
            <Link to="/" className="navbar__link">
              Login
            </Link>
          )}
          {token && (
            <>
              <Link to="/book" className="navbar__link">
                Book Parcel
              </Link>
              <Link to="/my-parcels" className="navbar__link">
                My Parcels
              </Link>
              {role === 'agent' && (
                <Link to="/agent" className="navbar__link">
                  Agent Panel
                </Link>
              )}
            </>
          )}
        </nav>

        {token && (
          <div className="navbar__user">
            <span className="navbar__user-info">
              {customer?.name || 'User'} ({role})
            </span>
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
