const express = require('express');
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const Property = require('../models/Property');
const Enquiry = require('../models/Enquiry');
const { requireAuth, optionalAuth } = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = express.Router();
const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(__dirname, '..', '..', 'uploads');

const isId = (id) => mongoose.Types.ObjectId.isValid(id);

const parseBody = (b) => {
  const num = (v) => (v === undefined || v === '' ? undefined : Number(v));
  let amenities = b.amenities;
  if (typeof amenities === 'string') {
    amenities = amenities.split(',').map((s) => s.trim()).filter(Boolean);
  }
  const out = {
    title: b.title,
    description: b.description,
    listingType: b.listingType,
    propertyType: b.propertyType,
    price: num(b.price),
    deposit: num(b.deposit),
    bedrooms: num(b.bedrooms),
    bathrooms: num(b.bathrooms),
    areaSqft: num(b.areaSqft),
    furnishing: b.furnishing,
    amenities,
    address: b.address,
    city: b.city,
    locality: b.locality,
  };
  Object.keys(out).forEach((k) => out[k] === undefined && delete out[k]);
  return out;
};

const removeFiles = (files = []) =>
  files.forEach((f) => fs.unlink(path.join(UPLOAD_DIR, path.basename(f)), () => {}));

// Public list with filters. Owner contact is NOT included in the list.
router.get('/', async (req, res, next) => {
  try {
    const { q, city, listingType, propertyType, minPrice, maxPrice, bedrooms, furnishing } = req.query;
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(parseInt(req.query.limit) || 12, 50);

    const filter = { status: 'active' };
    if (listingType) filter.listingType = listingType;
    if (propertyType) filter.propertyType = propertyType;
    if (furnishing) filter.furnishing = furnishing;
    if (city) filter.city = new RegExp(`^${city.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
    if (bedrooms) filter.bedrooms = { $gte: Number(bedrooms) };
    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = Number(minPrice);
      if (maxPrice) filter.price.$lte = Number(maxPrice);
    }
    if (q) filter.$text = { $search: q };

    const sort = { createdAt: -1 };
    if (req.query.sort === 'price_asc') Object.assign(sort, { price: 1 }), delete sort.createdAt;
    if (req.query.sort === 'price_desc') Object.assign(sort, { price: -1 }), delete sort.createdAt;

    const [items, total] = await Promise.all([
      Property.find(filter).sort(sort).skip((page - 1) * limit).limit(limit),
      Property.countDocuments(filter),
    ]);
    res.json({ items, total, page, pages: Math.ceil(total / limit) });
  } catch (e) {
    next(e);
  }
});

// Logged-in user's own listings
router.get('/mine/list', requireAuth, async (req, res, next) => {
  try {
    const items = await Property.find({ owner: req.userId }).sort({ createdAt: -1 });
    res.json({ items });
  } catch (e) {
    next(e);
  }
});

// Enquiries received on the owner's listings
router.get('/mine/enquiries', requireAuth, async (req, res, next) => {
  try {
    const items = await Enquiry.find({ owner: req.userId })
      .populate('property', 'title city')
      .sort({ createdAt: -1 });
    res.json({ items });
  } catch (e) {
    next(e);
  }
});

// Detail. Owner contact details are only returned to logged-in users.
router.get('/:id', optionalAuth, async (req, res, next) => {
  try {
    if (!isId(req.params.id)) return res.status(404).json({ message: 'Property not found' });
    const property = await Property.findById(req.params.id).populate('owner', 'name phone email');
    if (!property) return res.status(404).json({ message: 'Property not found' });

    const data = property.toObject();
    const isOwner = req.userId && String(property.owner._id) === req.userId;
    if (req.userId) {
      data.contact = { name: property.owner.name, phone: property.owner.phone, email: property.owner.email };
    } else {
      data.contact = { name: property.owner.name };
    }
    data.isOwner = Boolean(isOwner);
    data.owner = property.owner._id;
    res.json(data);
  } catch (e) {
    next(e);
  }
});

router.post('/', requireAuth, upload.array('images', 8), async (req, res, next) => {
  const files = (req.files || []).map((f) => f.filename);
  try {
    const data = parseBody(req.body);
    const property = await Property.create({ ...data, owner: req.userId, images: files });
    res.status(201).json(property);
  } catch (e) {
    removeFiles(files);
    if (e.name === 'ValidationError') e.status = 400;
    next(e);
  }
});

router.put('/:id', requireAuth, upload.array('images', 8), async (req, res, next) => {
  const newFiles = (req.files || []).map((f) => f.filename);
  try {
    if (!isId(req.params.id)) return res.status(404).json({ message: 'Property not found' });
    const property = await Property.findById(req.params.id);
    if (!property) return res.status(404).json({ message: 'Property not found' });
    if (String(property.owner) !== req.userId) {
      removeFiles(newFiles);
      return res.status(403).json({ message: 'Not your listing' });
    }

    Object.assign(property, parseBody(req.body));

    let remove = req.body.removeImages || [];
    if (typeof remove === 'string') remove = [remove];
    const toRemove = property.images.filter((i) => remove.includes(i));
    property.images = property.images.filter((i) => !toRemove.includes(i)).concat(newFiles);
    if (req.body.status && ['active', 'closed'].includes(req.body.status)) property.status = req.body.status;

    await property.save();
    removeFiles(toRemove);
    res.json(property);
  } catch (e) {
    removeFiles(newFiles);
    if (e.name === 'ValidationError') e.status = 400;
    next(e);
  }
});

router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    if (!isId(req.params.id)) return res.status(404).json({ message: 'Property not found' });
    const property = await Property.findById(req.params.id);
    if (!property) return res.status(404).json({ message: 'Property not found' });
    if (String(property.owner) !== req.userId) return res.status(403).json({ message: 'Not your listing' });
    removeFiles(property.images);
    await Enquiry.deleteMany({ property: property._id });
    await property.deleteOne();
    res.json({ message: 'Deleted' });
  } catch (e) {
    next(e);
  }
});

// Send an enquiry to the owner (login required)
router.post('/:id/enquiries', requireAuth, async (req, res, next) => {
  try {
    if (!isId(req.params.id)) return res.status(404).json({ message: 'Property not found' });
    const property = await Property.findById(req.params.id);
    if (!property) return res.status(404).json({ message: 'Property not found' });
    if (String(property.owner) === req.userId) {
      return res.status(400).json({ message: 'You cannot enquire on your own listing' });
    }
    const { name, email, phone, message } = req.body;
    if (!name || !email || !phone) return res.status(400).json({ message: 'Name, email and phone are required' });
    const enquiry = await Enquiry.create({
      property: property._id,
      owner: property.owner,
      name,
      email,
      phone,
      message,
    });
    res.status(201).json(enquiry);
  } catch (e) {
    next(e);
  }
});

module.exports = router;
