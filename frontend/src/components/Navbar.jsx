import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="nav">
      <div className="nav-inner">
        <Link to="/" className="brand">🏠 HomeFinder</Link>
        <nav className="nav-links">
          <NavLink to="/" end>Browse</NavLink>
          {user ? (
            <>
              <NavLink to="/my-listings">My listings</NavLink>
              <NavLink to="/enquiries">Enquiries</NavLink>
              <Link to="/post" className="btn btn-primary btn-sm">Post property</Link>
              <span className="muted hide-sm">Hi, {user.name.split(' ')[0]}</span>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  logout();
                  navigate('/');
                }}
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login">Login</NavLink>
              <Link to="/register" className="btn btn-primary btn-sm">Sign up</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
