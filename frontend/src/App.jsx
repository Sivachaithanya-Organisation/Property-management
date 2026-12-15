import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import Home from './pages/Home.jsx';
import PropertyDetail from './pages/PropertyDetail.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import PropertyForm from './pages/PropertyForm.jsx';
import MyListings from './pages/MyListings.jsx';
import Enquiries from './pages/Enquiries.jsx';
import { useAuth } from './AuthContext.jsx';

function Protected({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <div className="container muted">Loading…</div>;
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  return children;
}

export default function App() {
  return (
    <>
      <Navbar />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/property/:id" element={<PropertyDetail />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/post" element={<Protected><PropertyForm /></Protected>} />
          <Route path="/edit/:id" element={<Protected><PropertyForm /></Protected>} />
          <Route path="/my-listings" element={<Protected><MyListings /></Protected>} />
          <Route path="/enquiries" element={<Protected><Enquiries /></Protected>} />
          <Route path="*" element={<div className="container">Page not found.</div>} />
        </Routes>
      </main>
      <footer className="footer">© {new Date().getFullYear()} HomeFinder · Demo mode: data is kept in memory and resets when the server restarts</footer>
    </>
  );
}
