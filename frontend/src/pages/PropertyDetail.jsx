import { useEffect, useState } from 'react';
import { Link, useParams, useLocation } from 'react-router-dom';
import { api, formatPrice, imageUrl } from '../api.js';
import { useAuth } from '../AuthContext.jsx';

export default function PropertyDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const location = useLocation();
  const [p, setP] = useState(null);
  const [error, setError] = useState('');
  const [active, setActive] = useState(0);
  const [form, setForm] = useState({ name: '', email: '', phone: '', message: '' });
  const [sent, setSent] = useState(false);
  const [formError, setFormError] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    setP(null);
    api(`/properties/${id}`)
      .then(setP)
      .catch((e) => setError(e.message));
  }, [id, user]);

  useEffect(() => {
    if (user) setForm((f) => ({ ...f, name: user.name, email: user.email, phone: user.phone }));
  }, [user]);

  if (error) return <div className="container"><div className="alert">{error}</div></div>;
  if (!p) return <div className="container muted">Loading…</div>;

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const send = async (e) => {
    e.preventDefault();
    setFormError('');
    setSending(true);
    try {
      await api(`/properties/${id}/enquiries`, { method: 'POST', body: form });
      setSent(true);
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSending(false);
    }
  };

  const images = p.images || [];

  return (
    <div className="container detail">
      <div className="detail-main">
        <div className="gallery card">
          {images.length ? (
            <>
              <img className="gallery-main" src={imageUrl(images[active])} alt={p.title} />
              {images.length > 1 && (
                <div className="thumbs">
                  {images.map((im, i) => (
                    <img
                      key={im}
                      src={imageUrl(im)}
                      alt=""
                      className={i === active ? 'on' : ''}
                      onClick={() => setActive(i)}
                    />
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="no-img big">No photos uploaded</div>
          )}
        </div>

        <div className="card pad">
          <div className="row between wrap">
            <div>
              <span className={`badge inline ${p.listingType}`}>
                {p.listingType === 'rent' ? 'For Rent' : 'For Sale'}
              </span>
              <h1 style={{ margin: '8px 0 4px' }}>{p.title}</h1>
              <div className="muted">{[p.address, p.locality, p.city].filter(Boolean).join(', ')}</div>
            </div>
            <div className="big-price">{formatPrice(p.price, p.listingType)}</div>
          </div>

          <div className="facts">
            <div><b>{p.bedrooms}</b><span>Bedrooms</span></div>
            <div><b>{p.bathrooms}</b><span>Bathrooms</span></div>
            <div><b>{p.areaSqft || '-'}</b><span>Sq. ft</span></div>
            <div><b className="cap">{p.propertyType}</b><span>Type</span></div>
            <div><b className="cap">{p.furnishing}</b><span>Furnishing</span></div>
            {p.listingType === 'rent' && <div><b>{formatPrice(p.deposit)}</b><span>Deposit</span></div>}
          </div>

          {p.description && (
            <>
              <h3>About this property</h3>
              <p style={{ whiteSpace: 'pre-wrap' }}>{p.description}</p>
            </>
          )}
          {p.amenities?.length > 0 && (
            <>
              <h3>Amenities</h3>
              <div className="chips">
                {p.amenities.map((a) => (
                  <span key={a} className="chip">{a}</span>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      <aside className="detail-side">
        <div className="card pad sticky">
          <h3 style={{ marginTop: 0 }}>Contact owner</h3>
          {!user ? (
            <>
              <p className="muted">Owner: {p.contact.name}</p>
              <p>Login to view the owner's phone number and send an enquiry.</p>
              <Link to="/login" state={{ from: location.pathname }} className="btn btn-primary block">
                Login to contact
              </Link>
              <p className="small muted center">
                New here? <Link to="/register" state={{ from: location.pathname }}>Create an account</Link>
              </p>
            </>
          ) : (
            <>
              <div className="owner-box">
                <div><b>{p.contact.name}</b></div>
                <div>📞 <a href={`tel:${p.contact.phone}`}>{p.contact.phone}</a></div>
                <div>✉️ <a href={`mailto:${p.contact.email}`}>{p.contact.email}</a></div>
              </div>

              {p.isOwner ? (
                <Link to={`/edit/${p._id}`} className="btn btn-ghost block">Edit your listing</Link>
              ) : sent ? (
                <div className="success">Enquiry sent! The owner will contact you.</div>
              ) : (
                <form onSubmit={send}>
                  <label>Your name</label>
                  <input required value={form.name} onChange={set('name')} />
                  <label>Email</label>
                  <input required type="email" value={form.email} onChange={set('email')} />
                  <label>Phone</label>
                  <input required value={form.phone} onChange={set('phone')} />
                  <label>Message</label>
                  <textarea
                    rows="3"
                    value={form.message}
                    onChange={set('message')}
                    placeholder="Hi, I'm interested in this property…"
                  />
                  {formError && <div className="alert">{formError}</div>}
                  <button className="btn btn-primary block" disabled={sending}>
                    {sending ? 'Sending…' : 'Send enquiry'}
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
