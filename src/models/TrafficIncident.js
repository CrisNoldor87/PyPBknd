import mongoose from 'mongoose';

const trafficIncidentSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, index: true },
    citySlug: { type: String, required: true, default: 'pasto', lowercase: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    category: {
      type: String,
      required: true,
      enum: ['trancon', 'desfile', 'obra', 'bloqueo', 'alerta'],
    },
    severity: {
      type: String,
      required: true,
      enum: ['critico', 'moderado', 'preventivo'],
      default: 'moderado',
    },
    sector: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 500 },
    coordinates: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
    },
    routePath: {
      type: [[Number]], // [[lat, lng], ...]
      default: [],
    },
    scheduleLabel: { type: String, default: '' },
    authority: { type: String, default: 'Reporte ciudadano' },
    alternateRoute: { type: String, default: '' },
    source: { type: String, enum: ['official', 'community'], default: 'community' },
    expiresAt: { type: Date, default: null },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const TrafficIncident =
  mongoose.models.TrafficIncident || mongoose.model('TrafficIncident', trafficIncidentSchema);
