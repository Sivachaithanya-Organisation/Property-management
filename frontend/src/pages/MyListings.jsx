import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, formatPrice, imageUrl } from '../api.js';

export default function MyListings() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');

  const load = () =>
    api('/properties/mine/list')
      .then((d) => setItems(d.items))
      .catch((e) => setError(e.message));

  useEffect(() => {
    load();
  }, []);

  const remove = async (id) => {
    if (!window.confirm('Delete this listing permanently?')) return;
    try {
      await api(`/properties/${id}`, { method: 'DELETE' });
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  const toggle = async (p) => {
    const fd = new FormData();
    fd.append('status', p.status === 'active' ? 'closed' : 'active');
    try {
      await api(`/properties/${p._id}`, { method: 'PUT', form: fd });
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div className="container">
      <div className="row between">
        <h2>My listings</h2>
        <Link to="/post" className="btn btn-primary">+ Post property</Link>
      </div>
      {error && <div className="alert">{error}</div>}
      {!items ? (
        <div className="muted">Loading…</div>
      ) : items.length === 0 ? (
        <div className="card empty">
          You haven't posted any property yet. <Link to="/post">Post your first one</Link>.
        </div>
      ) : (
        <div className="list">
          {items.map((p) => (
            <div key={p._id} className="card list-item">
              <div className="li-img">
                {p.images[0] ? <img src={imageUrl(p.images[0])} alt="" /> : <div className="no-img">No photo</div>}
              </div>
              <div className="li-body">
                <Link to={`/property/${p._id}`}><b>{p.title}</b></Link>
                <div className="muted small">{[p.locality, p.city].filter(Boolean).join(', ')}</div>
                <div>
                  {formatPrice(p.price, p.listingType)}{' '}
                  <span className={`badge inline ${p.listingType}`}>{p.listingType}</span>{' '}
                  <span className={`badge inline st-${p.status}`}>{p.status}</span>
                </div>
              </div>
              <div className="li-actions">
                <Link to={`/edit/${p._id}`} className="btn btn-ghost btn-sm">Edit</Link>
                <button className="btn btn-ghost btn-sm" onClick={() => toggle(p)}>
                  {p.status === 'active' ? 'Mark closed' : 'Reopen'}
                </button>
                <button className="btn btn-danger btn-sm" onClick={() => remove(p._id)}>Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
