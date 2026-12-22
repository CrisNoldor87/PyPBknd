import mongoose from 'mongoose';

// Modelo preparado para la Fase 2: contenido local de San Juan de Pasto
const localEventSchema = new mongoose.Schema(
  {
    citySlug: { type: String, required: true, default: 'pasto', index: true },
    title: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['cultura', 'movilidad', 'carnaval', 'deporte', 'civico', 'gastronomia'],
      default: 'cultura',
    },
    description: { type: String, default: '' },
    location: { type: String, default: '' },
    startsAt: { type: Date, required: true },
    endsAt: { type: Date, default: null },
    sourceUrl: { type: String, default: '' },
    featured: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const LocalEvent =
  mongoose.models.LocalEvent || mongoose.model('LocalEvent', localEventSchema);
