import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await register(form);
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
        <h2 style={{ marginTop: 0 }}>Create your account</h2>
        {error && <div className="alert">{error}</div>}
        <label>Full name</label>
        <input required value={form.name} onChange={set('name')} />
        <label>Email</label>
        <input type="email" required value={form.email} onChange={set('email')} />
        <label>Phone</label>
        <input required value={form.phone} onChange={set('phone')} />
        <label>Password (min 6 characters)</label>
        <input type="password" minLength="6" required value={form.password} onChange={set('password')} />
        <button className="btn btn-primary block" disabled={busy}>{busy ? 'Creating…' : 'Sign up'}</button>
        <p className="small muted center">
          Already registered? <Link to="/login" state={location.state}>Login</Link>
        </p>
      </form>
    </div>
  );
}
