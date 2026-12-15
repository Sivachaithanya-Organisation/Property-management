// In-memory data store. Nothing is written to disk or to a database:
// everything (users, listings, enquiries, photos) is lost when the process restarts.
const crypto = require('crypto');
const bcrypt = require('bcryptjs');

const db = {
  users: new Map(),
  properties: new Map(),
  enquiries: new Map(),
  images: new Map(), // filename -> { buffer, mimetype }
};

const MAX_IMAGE_BYTES = (Number(process.env.MAX_IMAGE_MB) || 100) * 1024 * 1024;
let imageBytes = 0;

const newId = () => crypto.randomUUID();
const now = () => new Date().toISOString();

const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/svg+xml': '.svg' };

function addImage(buffer, mimetype, fixedName) {
  if (imageBytes + buffer.length > MAX_IMAGE_BYTES) {
    const e = new Error('Server photo storage is full. Try again later or use fewer/smaller photos.');
    e.status = 507;
    throw e;
  }
  const name = fixedName || crypto.randomBytes(12).toString('hex') + (EXT[mimetype] || '');
  db.images.set(name, { buffer, mimetype });
  imageBytes += buffer.length;
  return name;
}

function getImage(name) {
  return db.images.get(name);
}

function removeImage(name) {
  const img = db.images.get(name);
  if (img) {
    imageBytes -= img.buffer.length;
    db.images.delete(name);
  }
}

// ---- users ----
function createUser({ name, email, phone, passwordHash, _id }) {
  const user = { _id: _id || newId(), name, email, phone, passwordHash, createdAt: now() };
  db.users.set(user._id, user);
  return user;
}
const findUserByEmail = (email) =>
  [...db.users.values()].find((u) => u.email === String(email).toLowerCase());
const findUserById = (id) => db.users.get(id);

// ---- properties ----
function createProperty(data) {
  const ts = now();
  const p = { _id: newId(), status: 'active', ...data, createdAt: ts, updatedAt: ts };
  db.properties.set(p._id, p);
  return p;
}

// ---- seed data ----
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function placeholderSvg(title, subtitle, c1, c2) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="560" viewBox="0 0 800 560">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>
<rect width="800" height="560" fill="url(#g)"/>
<g fill="#ffffff" fill-opacity="0.9"><path d="M400 150 L560 270 L540 270 L540 390 L260 390 L260 270 L240 270 Z"/></g>
<rect x="370" y="300" width="60" height="90" fill="${c2}"/>
<text x="400" y="450" font-family="Arial,sans-serif" font-size="34" font-weight="700" fill="#ffffff" text-anchor="middle">${esc(title)}</text>
<text x="400" y="490" font-family="Arial,sans-serif" font-size="22" fill="#ffffff" fill-opacity="0.85" text-anchor="middle">${esc(subtitle)}</text>
</svg>`;
}

function seed() {
  const demo = createUser({
    _id: 'demo-user',
    name: 'Demo Owner',
    email: 'demo@homefinder.com',
    phone: '9876543210',
    passwordHash: bcrypt.hashSync('demo123', 10),
  });

  const samples = [
    { title: '2 BHK Apartment near Metro', listingType: 'rent', propertyType: 'apartment', price: 28000, deposit: 100000, bedrooms: 2, bathrooms: 2, areaSqft: 1050, furnishing: 'semi', amenities: ['Parking', 'Lift', 'Power backup'], city: 'Hyderabad', locality: 'Madhapur', address: 'Road No. 2, Madhapur', description: 'Bright, well-ventilated flat five minutes from the metro station. Gated community with 24x7 security.', c: ['#0d9488', '#134e4a'] },
    { title: 'Spacious 3 BHK Villa with Garden', listingType: 'sale', propertyType: 'villa', price: 18500000, bedrooms: 3, bathrooms: 3, areaSqft: 2400, furnishing: 'unfurnished', amenities: ['Garden', 'Parking', 'Gym', 'Club house'], city: 'Hyderabad', locality: 'Gachibowli', address: 'Phase 2, Gachibowli', description: 'Independent villa in a gated layout with private garden and two-car parking.', c: ['#d97706', '#78350f'] },
    { title: '1 BHK Studio for Working Professionals', listingType: 'rent', propertyType: 'apartment', price: 16000, deposit: 50000, bedrooms: 1, bathrooms: 1, areaSqft: 560, furnishing: 'furnished', amenities: ['Wi-Fi', 'Lift', 'Security'], city: 'Bengaluru', locality: 'Indiranagar', address: '12th Main, Indiranagar', description: 'Fully furnished studio, ideal for a single professional. Walkable to cafes and offices.', c: ['#2563eb', '#1e3a8a'] },
    { title: '3 BHK Flat with Sea View', listingType: 'sale', propertyType: 'apartment', price: 32000000, bedrooms: 3, bathrooms: 3, areaSqft: 1650, furnishing: 'semi', amenities: ['Sea view', 'Parking', 'Swimming pool', 'Gym'], city: 'Mumbai', locality: 'Bandra West', address: 'Carter Road', description: 'High-floor apartment with sea-facing balcony in a premium tower.', c: ['#7c3aed', '#4c1d95'] },
    { title: 'Independent House, Family Preferred', listingType: 'rent', propertyType: 'house', price: 35000, deposit: 150000, bedrooms: 4, bathrooms: 3, areaSqft: 2000, furnishing: 'unfurnished', amenities: ['Parking', 'Terrace', 'Borewell'], city: 'Pune', locality: 'Kothrud', address: 'Karve Nagar', description: 'Ground plus one independent house with terrace and ample parking.', c: ['#db2777', '#831843'] },
    { title: 'Commercial Office Space', listingType: 'rent', propertyType: 'commercial', price: 85000, deposit: 400000, bedrooms: 0, bathrooms: 2, areaSqft: 1800, furnishing: 'semi', amenities: ['Power backup', 'Lift', 'Parking', 'Conference room'], city: 'Chennai', locality: 'OMR', address: 'Sholinganallur', description: 'Ready-to-use office floor with 40 workstations, pantry and 24x7 access.', c: ['#475569', '#0f172a'] },
    { title: 'Residential Plot, DTCP Approved', listingType: 'sale', propertyType: 'plot', price: 6500000, bedrooms: 0, bathrooms: 0, areaSqft: 2400, furnishing: 'unfurnished', amenities: ['Gated layout', 'Wide roads', 'Water connection'], city: 'Hyderabad', locality: 'Shamshabad', address: 'Near ORR Exit 15', description: 'East-facing 267 sq. yd. plot in an approved layout. Clear title.', c: ['#65a30d', '#365314'] },
    { title: 'PG for Students, Meals Included', listingType: 'rent', propertyType: 'pg', price: 9000, deposit: 9000, bedrooms: 1, bathrooms: 1, areaSqft: 200, furnishing: 'furnished', amenities: ['Meals', 'Wi-Fi', 'Laundry'], city: 'Bengaluru', locality: 'HSR Layout', address: 'Sector 2, HSR Layout', description: 'Twin-sharing rooms with three meals a day, Wi-Fi and housekeeping.', c: ['#ea580c', '#7c2d12'] },
  ];

  samples.forEach((s, i) => {
    const { c, ...rest } = s;
    const imgName = `sample-${i + 1}.svg`;
    addImage(Buffer.from(placeholderSvg(s.title, `${s.locality}, ${s.city}`, c[0], c[1])), 'image/svg+xml', imgName);
    createProperty({ deposit: 0, ...rest, owner: demo._id, images: [imgName] });
  });
}

module.exports = {
  db,
  newId,
  now,
  addImage,
  getImage,
  removeImage,
  createUser,
  findUserByEmail,
  findUserById,
  createProperty,
  seed,
};
