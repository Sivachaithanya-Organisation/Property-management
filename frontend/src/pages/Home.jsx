import { useEffect, useState } from 'react';
import { api } from '../api.js';
import PropertyCard from '../components/PropertyCard.jsx';

const empty = {
  q: '',
  city: '',
  listingType: '',
  propertyType: '',
  bedrooms: '',
  minPrice: '',
  maxPrice: '',
  sort: '',
};

export default function Home() {
  const [filters, setFilters] = useState(empty);
  const [applied, setApplied] = useState(empty);
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ items: [], total: 0, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const params = new URLSearchParams();
    Object.entries(applied).forEach(([k, v]) => v && params.set(k, v));
    params.set('page', page);
    setLoading(true);
    setError('');
    api(`/properties?${params}`)
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [applied, page]);

  const set = (k) => (e) => setFilters({ ...filters, [k]: e.target.value });
  const submit = (e) => {
    e.preventDefault();
    setPage(1);
    setApplied(filters);
  };
  const reset = () => {
    setFilters(empty);
    setApplied(empty);
    setPage(1);
  };
  const setType = (t) => {
    const next = { ...filters, listingType: t };
    setFilters(next);
    setApplied(next);
    setPage(1);
  };

  return (
    <>
      <section className="hero">
        <div className="container">
          <h1>Find your next home</h1>
          <p>Rent or buy directly from owners. No brokerage.</p>
          <div className="tabs">
            {[['', 'All'], ['rent', 'Rent'], ['sale', 'Buy']].map(([v, label]) => (
              <button
                key={v}
                className={`tab ${filters.listingType === v ? 'active' : ''}`}
                onClick={() => setType(v)}
                type="button"
              >
                {label}
              </button>
            ))}
          </div>
          <form className="search" onSubmit={submit}>
            <input placeholder="Search locality, title…" value={filters.q} onChange={set('q')} />
            <input placeholder="City" value={filters.city} onChange={set('city')} />
            <button className="btn btn-primary">Search</button>
          </form>
        </div>
      </section>

      <div className="container layout">
        <aside className="card filters">
          <h3>Filters</h3>
          <form onSubmit={submit}>
            <label>Property type</label>
            <select value={filters.propertyType} onChange={set('propertyType')}>
              <option value="">Any</option>
              <option value="apartment">Apartment</option>
              <option value="house">Independent house</option>
              <option value="villa">Villa</option>
              <option value="plot">Plot</option>
              <option value="commercial">Commercial</option>
              <option value="pg">PG / Hostel</option>
            </select>
            <label>Min bedrooms</label>
            <select value={filters.bedrooms} onChange={set('bedrooms')}>
              <option value="">Any</option>
              {[1, 2, 3, 4].map((n) => (
                <option key={n} value={n}>{n}+</option>
              ))}
            </select>
            <label>Price range (₹)</label>
            <div className="row">
              <input type="number" min="0" placeholder="Min" value={filters.minPrice} onChange={set('minPrice')} />
              <input type="number" min="0" placeholder="Max" value={filters.maxPrice} onChange={set('maxPrice')} />
            </div>
            <label>Sort by</label>
            <select value={filters.sort} onChange={set('sort')}>
              <option value="">Newest</option>
              <option value="price_asc">Price: low to high</option>
              <option value="price_desc">Price: high to low</option>
            </select>
            <div className="row" style={{ marginTop: 14 }}>
              <button className="btn btn-primary">Apply</button>
              <button type="button" className="btn btn-ghost" onClick={reset}>Reset</button>
            </div>
          </form>
        </aside>

        <section>
          <div className="muted" style={{ marginBottom: 12 }}>
            {loading ? 'Loading…' : `${data.total} propert${data.total === 1 ? 'y' : 'ies'} found`}
          </div>
          {error && <div className="alert">{error}</div>}
          <div className="grid">
            {data.items.map((p) => (
              <PropertyCard key={p._id} p={p} />
            ))}
          </div>
          {!loading && !error && data.items.length === 0 && (
            <div className="card empty">No properties match your search. Try changing the filters.</div>
          )}
          {data.pages > 1 && (
            <div className="pager">
              <button className="btn btn-ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                ← Prev
              </button>
              <span>Page {page} of {data.pages}</span>
              <button className="btn btn-ghost" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>
                Next →
              </button>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
