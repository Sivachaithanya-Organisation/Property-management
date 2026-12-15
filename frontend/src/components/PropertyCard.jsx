import { Link } from 'react-router-dom';
import { formatPrice, imageUrl } from '../api.js';

export default function PropertyCard({ p }) {
  const img = imageUrl(p.images && p.images[0]);
  return (
    <Link to={`/property/${p._id}`} className="card prop-card">
      <div className="prop-img">
        {img ? <img src={img} alt={p.title} loading="lazy" /> : <div className="no-img">No photo</div>}
        <span className={`badge ${p.listingType}`}>{p.listingType === 'rent' ? 'For Rent' : 'For Sale'}</span>
      </div>
      <div className="prop-body">
        <div className="prop-price">{formatPrice(p.price, p.listingType)}</div>
        <div className="prop-title">{p.title}</div>
        <div className="muted small">
          {[p.locality, p.city].filter(Boolean).join(', ')}
        </div>
        <div className="prop-meta">
          {p.propertyType !== 'plot' && p.propertyType !== 'commercial' && <span>{p.bedrooms} BHK</span>}
          {p.areaSqft > 0 && <span>{p.areaSqft} sqft</span>}
          <span className="cap">{p.furnishing}</span>
        </div>
      </div>
    </Link>
  );
}
