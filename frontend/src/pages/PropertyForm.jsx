import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api, imageUrl } from '../api.js';

const blank = {
  title: '',
  description: '',
  listingType: 'rent',
  propertyType: 'apartment',
  price: '',
  deposit: '',
  bedrooms: 1,
  bathrooms: 1,
  areaSqft: '',
  furnishing: 'unfurnished',
  amenities: '',
  address: '',
  city: '',
  locality: '',
  status: 'active',
};

export default function PropertyForm() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const [form, setForm] = useState(blank);
  const [existing, setExisting] = useState([]);
  const [removed, setRemoved] = useState([]);
  const [files, setFiles] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(editing);

  useEffect(() => {
    if (!editing) return;
    api(`/properties/${id}`)
      .then((p) => {
        if (!p.isOwner) {
          navigate('/my-listings', { replace: true });
          return;
        }
        setForm({
          ...blank,
          ...Object.fromEntries(Object.keys(blank).map((k) => [k, p[k] ?? blank[k]])),
          amenities: (p.amenities || []).join(', '),
        });
        setExisting(p.images || []);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id, editing, navigate]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const totalImages = existing.length - removed.length + files.length;

  const pickFiles = (e) => {
    const picked = Array.from(e.target.files);
    setFiles((prev) => [...prev, ...picked].slice(0, 8));
    e.target.value = '';
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (totalImages > 8) return setError('Maximum 8 photos per listing');
    setBusy(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      files.forEach((f) => fd.append('images', f));
      removed.forEach((r) => fd.append('removeImages', r));
      const saved = await api(editing ? `/properties/${id}` : '/properties', {
        method: editing ? 'PUT' : 'POST',
        form: fd,
      });
      navigate(`/property/${saved._id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <div className="container muted">Loading…</div>;

  const showRooms = !['plot', 'commercial'].includes(form.propertyType);

  return (
    <div className="container narrow wide">
      <form className="card pad" onSubmit={submit}>
        <h2 style={{ marginTop: 0 }}>{editing ? 'Edit property' : 'Post your property'}</h2>
        {error && <div className="alert">{error}</div>}

        <div className="grid2">
          <div>
            <label>I want to</label>
            <select value={form.listingType} onChange={set('listingType')}>
              <option value="rent">Rent out</option>
              <option value="sale">Sell</option>
            </select>
          </div>
          <div>
            <label>Property type</label>
            <select value={form.propertyType} onChange={set('propertyType')}>
              <option value="apartment">Apartment</option>
              <option value="house">Independent house</option>
              <option value="villa">Villa</option>
              <option value="plot">Plot</option>
              <option value="commercial">Commercial</option>
              <option value="pg">PG / Hostel</option>
            </select>
          </div>
        </div>

        <label>Title</label>
        <input required value={form.title} onChange={set('title')} placeholder="e.g. 2 BHK flat near Metro station" />

        <label>Description</label>
        <textarea rows="4" value={form.description} onChange={set('description')} />

        <div className="grid2">
          <div>
            <label>{form.listingType === 'rent' ? 'Monthly rent (₹)' : 'Sale price (₹)'}</label>
            <input type="number" min="0" required value={form.price} onChange={set('price')} />
          </div>
          {form.listingType === 'rent' && (
            <div>
              <label>Security deposit (₹)</label>
              <input type="number" min="0" value={form.deposit} onChange={set('deposit')} />
            </div>
          )}
        </div>

        <div className="grid3">
          {showRooms && (
            <>
              <div>
                <label>Bedrooms</label>
                <input type="number" min="0" value={form.bedrooms} onChange={set('bedrooms')} />
              </div>
              <div>
                <label>Bathrooms</label>
                <input type="number" min="0" value={form.bathrooms} onChange={set('bathrooms')} />
              </div>
            </>
          )}
          <div>
            <label>Area (sq. ft)</label>
            <input type="number" min="0" value={form.areaSqft} onChange={set('areaSqft')} />
          </div>
        </div>

        <label>Furnishing</label>
        <select value={form.furnishing} onChange={set('furnishing')}>
          <option value="unfurnished">Unfurnished</option>
          <option value="semi">Semi-furnished</option>
          <option value="furnished">Fully furnished</option>
        </select>

        <label>Amenities (comma separated)</label>
        <input value={form.amenities} onChange={set('amenities')} placeholder="Parking, Lift, Gym, Power backup" />

        <div className="grid2">
          <div>
            <label>City</label>
            <input required value={form.city} onChange={set('city')} />
          </div>
          <div>
            <label>Locality / Area</label>
            <input value={form.locality} onChange={set('locality')} />
          </div>
        </div>
        <label>Address</label>
        <input value={form.address} onChange={set('address')} />

        {editing && (
          <>
            <label>Listing status</label>
            <select value={form.status} onChange={set('status')}>
              <option value="active">Active (visible to everyone)</option>
              <option value="closed">Closed (rented / sold, hidden)</option>
            </select>
          </>
        )}

        <label>Photos (JPG/PNG/WEBP, up to 8, 5MB each)</label>
        <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={pickFiles} />
        <div className="thumbs-edit">
          {existing
            .filter((i) => !removed.includes(i))
            .map((i) => (
              <div key={i} className="te">
                <img src={imageUrl(i)} alt="" />
                <button type="button" onClick={() => setRemoved([...removed, i])}>×</button>
              </div>
            ))}
          {files.map((f, idx) => (
            <div key={f.name + idx} className="te">
              <img src={URL.createObjectURL(f)} alt="" />
              <button type="button" onClick={() => setFiles(files.filter((_, i) => i !== idx))}>×</button>
            </div>
          ))}
        </div>

        <button className="btn btn-primary" disabled={busy} style={{ marginTop: 16 }}>
          {busy ? 'Saving…' : editing ? 'Save changes' : 'Publish listing'}
        </button>
      </form>
    </div>
  );
}
