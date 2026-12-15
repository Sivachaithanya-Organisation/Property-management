const mongoose = require('mongoose');

const propertySchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    listingType: { type: String, enum: ['rent', 'sale'], required: true, index: true },
    propertyType: {
      type: String,
      enum: ['apartment', 'house', 'villa', 'plot', 'commercial', 'pg'],
      required: true,
    },
    price: { type: Number, required: true, min: 0 },
    deposit: { type: Number, default: 0 },
    bedrooms: { type: Number, default: 0 },
    bathrooms: { type: Number, default: 0 },
    areaSqft: { type: Number, default: 0 },
    furnishing: { type: String, enum: ['unfurnished', 'semi', 'furnished'], default: 'unfurnished' },
    amenities: [String],
    address: { type: String, default: '' },
    city: { type: String, required: true, trim: true, index: true },
    locality: { type: String, default: '', trim: true },
    images: [String],
    status: { type: String, enum: ['active', 'closed'], default: 'active' },
  },
  { timestamps: true }
);

propertySchema.index({ title: 'text', locality: 'text', city: 'text', description: 'text' });

module.exports = mongoose.model('Property', propertySchema);
