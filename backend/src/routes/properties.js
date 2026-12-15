const express = require('express');
const store = require('../store');
const { requireAuth, optionalAuth } = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = express.Router();
const { db } = store;

const LISTING = ['rent', 'sale'];
const PTYPES = ['apartment', 'house', 'villa', 'plot', 'commercial', 'pg'];
const FURNISHING = ['unfurnished', 'semi', 'furnished'];

const bad = (msg, status = 400) => Object.assign(new Error(msg), { status });
const notFound = () => bad('Property not found', 404);

// ---- input parsing / validation ----
function parseBody(b) {
  const num = (v) => (v === undefined || v === '' ? undefined : Number(v));
  const str = (v) => (v === undefined ? undefined : String(v).trim());
  let amenities = b.amenities;
  if (typeof amenities === 'string') amenities = amenities.split(',').map((s) => s.trim()).filter(Boolean);

  const out = {
    title: str(b.title),
    description: str(b.description),
    listingType: b.listingType,
    propertyType: b.propertyType,
    price: num(b.price),
    deposit: num(b.deposit),
    bedrooms: num(b.bedrooms),
    bathrooms: num(b.bathrooms),
    areaSqft: num(b.areaSqft),
    furnishing: b.furnishing,
    amenities,
    address: str(b.address),
    city: str(b.city),
    locality: str(b.locality),
  };
  Object.keys(out).forEach((k) => out[k] === undefined && delete out[k]);
  return out;
}

function validate(d, creating) {
  if (creating) {
    for (const k of ['title', 'listingType', 'propertyType', 'city']) {
      if (!d[k]) throw bad(`${k} is required`);
    }
    if (d.price === undefined) throw bad('price is required');
  }
  if (d.listingType !== undefined && !LISTING.includes(d.listingType)) throw bad('Invalid listing type');
  if (d.propertyType !== undefined && !PTYPES.includes(d.propertyType)) throw bad('Invalid property type');
  if (d.furnishing !== undefined && !FURNISHING.includes(d.furnishing)) throw bad('Invalid furnishing');
  for (const k of ['price', 'deposit', 'bedrooms', 'bathrooms', 'areaSqft']) {
    if (d[k] !== undefined && (Number.isNaN(d[k]) || d[k] < 0)) throw bad(`${k} must be a non-negative number`);
  }
  if (d.title !== undefined && !d.title) throw bad('title is required');
  if (d.city !== undefined && !d.city) throw bad('city is required');
}

// Store uploaded photos; roll back if any fails (e.g. memory cap reached).
function savePhotos(files = []) {
  const saved = [];
  try {
    files.forEach((f) => saved.push(store.addImage(f.buffer, f.mimetype)));
  } catch (e) {
    saved.forEach(store.removeImage);
    throw e;
  }
  return saved;
}

const findOwn = (req) => {
  const p = db.properties.get(req.params.id);
  if (!p) throw notFound();
  if (p.owner !== req.userId) throw bad('Not your listing', 403);
  return p;
};

// ---- public list ----
router.get('/', (req, res) => {
  const { q, city, listingType, propertyType, minPrice, maxPrice, bedrooms, furnishing } = req.query;
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(parseInt(req.query.limit) || 12, 50);
  const needle = q ? String(q).toLowerCase() : '';

  let items = [...db.properties.values()].filter((p) => {
    if (p.status !== 'active') return false;
    if (listingType && p.listingType !== listingType) return false;
    if (propertyType && p.propertyType !== propertyType) return false;
    if (furnishing && p.furnishing !== furnishing) return false;
    if (city && p.city.toLowerCase() !== String(city).trim().toLowerCase()) return false;
    if (bedrooms && p.bedrooms < Number(bedrooms)) return false;
    if (minPrice && p.price < Number(minPrice)) return false;
    if (maxPrice && p.price > Number(maxPrice)) return false;
    if (needle) {
      const hay = [p.title, p.locality, p.city, p.description, p.address].join(' ').toLowerCase();
      if (!hay.includes(needle)) return false;
    }
    return true;
  });

  if (req.query.sort === 'price_asc') items.sort((a, b) => a.price - b.price);
  else if (req.query.sort === 'price_desc') items.sort((a, b) => b.price - a.price);
  else items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const total = items.length;
  items = items.slice((page - 1) * limit, page * limit);
  res.json({ items, total, page, pages: Math.max(Math.ceil(total / limit), 1) });
});

// ---- logged-in user's data (must be before /:id) ----
router.get('/mine/list', requireAuth, (req, res) => {
  const items = [...db.properties.values()]
    .filter((p) => p.owner === req.userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  res.json({ items });
});

router.get('/mine/enquiries', requireAuth, (req, res) => {
  const items = [...db.enquiries.values()]
    .filter((e) => e.owner === req.userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((e) => {
      const p = db.properties.get(e.property);
      return { ...e, property: p ? { _id: p._id, title: p.title, city: p.city } : null };
    });
  res.json({ items });
});

// ---- detail: owner contact only for logged-in users ----
router.get('/:id', optionalAuth, (req, res, next) => {
  try {
    const p = db.properties.get(req.params.id);
    if (!p) throw notFound();
    const owner = store.findUserById(p.owner);
    const contact = req.userId
      ? { name: owner.name, phone: owner.phone, email: owner.email }
      : { name: owner.name };
    res.json({ ...p, contact, isOwner: Boolean(req.userId && req.userId === p.owner) });
  } catch (e) {
    next(e);
  }
});

// ---- create / update / delete ----
router.post('/', requireAuth, upload.array('images', 8), (req, res, next) => {
  try {
    const data = parseBody(req.body);
    validate(data, true);
    const images = savePhotos(req.files);
    const p = store.createProperty({
      deposit: 0,
      bedrooms: 0,
      bathrooms: 0,
      areaSqft: 0,
      furnishing: 'unfurnished',
      description: '',
      address: '',
      locality: '',
      amenities: [],
      ...data,
      owner: req.userId,
      images,
    });
    res.status(201).json(p);
  } catch (e) {
    next(e);
  }
});

router.put('/:id', requireAuth, upload.array('images', 8), (req, res, next) => {
  try {
    const p = findOwn(req);
    const data = parseBody(req.body);
    validate(data, false);
    if (req.body.status !== undefined && !['active', 'closed'].includes(req.body.status)) {
      throw bad('Invalid status');
    }

    let remove = req.body.removeImages || [];
    if (typeof remove === 'string') remove = [remove];
    const keep = p.images.filter((i) => !remove.includes(i));
    const added = savePhotos(req.files);
    if (keep.length + added.length > 8) {
      added.forEach(store.removeImage);
      throw bad('Maximum 8 photos per listing');
    }

    p.images.filter((i) => remove.includes(i)).forEach(store.removeImage);
    Object.assign(p, data, { images: keep.concat(added), updatedAt: store.now() });
    if (req.body.status) p.status = req.body.status;
    res.json(p);
  } catch (e) {
    next(e);
  }
});

router.delete('/:id', requireAuth, (req, res, next) => {
  try {
    const p = findOwn(req);
    p.images.forEach(store.removeImage);
    for (const [id, e] of db.enquiries) if (e.property === p._id) db.enquiries.delete(id);
    db.properties.delete(p._id);
    res.json({ message: 'Deleted' });
  } catch (e) {
    next(e);
  }
});

// ---- enquiry to the owner ----
router.post('/:id/enquiries', requireAuth, (req, res, next) => {
  try {
    const p = db.properties.get(req.params.id);
    if (!p) throw notFound();
    if (p.owner === req.userId) throw bad('You cannot enquire on your own listing');
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim();
    const phone = String(req.body.phone || '').trim();
    if (!name || !email || !phone) throw bad('Name, email and phone are required');

    const enquiry = {
      _id: store.newId(),
      property: p._id,
      owner: p.owner,
      name,
      email,
      phone,
      message: String(req.body.message || '').trim(),
      createdAt: store.now(),
    };
    db.enquiries.set(enquiry._id, enquiry);
    res.status(201).json(enquiry);
  } catch (e) {
    next(e);
  }
});

module.exports = router;
