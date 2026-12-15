require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const store = require('./store');
const authRoutes = require('./routes/auth');
const propertyRoutes = require('./routes/properties');

const app = express();
const PORT = process.env.PORT || 5000;

if (process.env.SEED_DATA !== 'false') {
  store.seed();
  console.log('Seeded demo data (login: demo@homefinder.com / demo123)');
}

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: process.env.CORS_ORIGIN || true }));
app.use(express.json());
app.use(morgan('dev'));

// Photos are served straight from memory.
app.get('/uploads/:name', (req, res) => {
  const img = store.getImage(req.params.name);
  if (!img) return res.status(404).json({ message: 'Image not found' });
  res.set('Content-Type', img.mimetype);
  res.set('Cache-Control', 'public, max-age=3600');
  res.send(img.buffer);
});

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', authRoutes);
app.use('/api/properties', propertyRoutes);

app.use((req, res) => res.status(404).json({ message: 'Not found' }));
app.use((err, req, res, next) => {
  if (err.name === 'MulterError') err.status = 400;
  if (!err.status || err.status >= 500) console.error(err);
  res.status(err.status || 500).json({ message: err.message || 'Server error' });
});

app.listen(PORT, () => console.log(`API listening on ${PORT}`));
