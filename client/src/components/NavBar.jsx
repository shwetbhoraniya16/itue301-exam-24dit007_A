import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { customer, token, role, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/');
  }

  function linkClass(path) {
    return location.pathname === path ? 'nav-link active' : 'nav-link';
  }

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to={token ? (role === 'agent' ? '/agent' : '/my-parcels') : '/'} className="brand">
          <span className="brand-mark">SP</span>
          <span>SwiftParcel</span>
        </Link>

        <nav className="nav-links" aria-label="Primary Navigation">
          {!token && (
            <Link to="/" className={linkClass('/')}>
              Login
            </Link>
          )}

          {token && role === 'customer' && (
            <>
              <Link to="/book" className={linkClass('/book')}>
                Book Parcel
              </Link>
              <Link to="/my-parcels" className={linkClass('/my-parcels')}>
                My Parcels
              </Link>
            </>
          )}

          {token && role === 'agent' && (
            <Link to="/agent" className={linkClass('/agent')}>
              Agent Panel
            </Link>
          )}
        </nav>

        {token && (
          <div className="nav-user">
            <span className="user-pill">
              {customer?.name || 'User'} <small>({role})</small>
            </span>
            <button type="button" onClick={handleLogout} className="btn btn-outline btn-sm">
              Logout
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
