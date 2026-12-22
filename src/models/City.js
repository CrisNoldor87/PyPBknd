import mongoose from 'mongoose';

const citySchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    department: { type: String, required: true, trim: true },
    region: { type: String, default: 'Andina' },
    isFeatured: { type: Boolean, default: false },
    displayOrder: { type: Number, default: 100 },
    coordinates: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
    },
    altitudeMeters: { type: Number, default: null },
    tagline: { type: String, default: '' },
    authorityName: { type: String, default: '' },
    officialUrl: { type: String, default: '' },
    hasExtraLocalContent: { type: Boolean, default: false },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const City = mongoose.models.City || mongoose.model('City', citySchema);
