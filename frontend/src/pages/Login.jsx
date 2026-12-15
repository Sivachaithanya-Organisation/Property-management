import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(form.email, form.password);
      navigate(location.state?.from || '/', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container narrow">
      <form className="card pad" onSubmit={submit}>
        <h2 style={{ marginTop: 0 }}>Welcome back</h2>
        <p className="small muted">Demo account: demo@homefinder.com / demo123</p>
        {error && <div className="alert">{error}</div>}
        <label>Email</label>
        <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <label>Password</label>
        <input
          type="password"
          required
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
        />
        <button className="btn btn-primary block" disabled={busy}>{busy ? 'Logging in…' : 'Login'}</button>
        <p className="small muted center">
          No account? <Link to="/register" state={location.state}>Sign up</Link>
        </p>
      </form>
    </div>
  );
}
