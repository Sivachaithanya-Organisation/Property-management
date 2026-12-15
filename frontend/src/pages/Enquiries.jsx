import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';

export default function Enquiries() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/properties/mine/enquiries')
      .then((d) => setItems(d.items))
      .catch((e) => setError(e.message));
  }, []);

  return (
    <div className="container">
      <h2>Enquiries on your properties</h2>
      {error && <div className="alert">{error}</div>}
      {!items ? (
        <div className="muted">Loading…</div>
      ) : items.length === 0 ? (
        <div className="card empty">No enquiries yet.</div>
      ) : (
        <div className="list">
          {items.map((e) => (
            <div key={e._id} className="card pad">
              <div className="row between wrap">
                <b>{e.name}</b>
                <span className="muted small">{new Date(e.createdAt).toLocaleString()}</span>
              </div>
              <div className="small">
                For:{' '}
                {e.property ? (
                  <Link to={`/property/${e.property._id}`}>{e.property.title}</Link>
                ) : (
                  <i>deleted listing</i>
                )}
              </div>
              <div style={{ margin: '8px 0' }}>{e.message || <i className="muted">No message</i>}</div>
              <div className="small">
                📞 <a href={`tel:${e.phone}`}>{e.phone}</a> &nbsp; ✉️ <a href={`mailto:${e.email}`}>{e.email}</a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
