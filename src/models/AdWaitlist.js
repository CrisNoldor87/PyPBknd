import mongoose from 'mongoose';

const adWaitlistSchema = new mongoose.Schema(
  {
    referenceCode: { type: String, required: true, unique: true, index: true },
    businessName: { type: String, required: true, trim: true, maxlength: 120 },
    category: {
      type: String,
      required: true,
      enum: [
        'academia_conduccion',
        'taller_serviteca',
        'lavadero_detailing',
        'tramitacion_cda_soat',
        'gruas_parqueaderos',
        'repuestos_accesorios',
        'otro_movilidad',
      ],
    },
    citySlug: { type: String, default: 'pasto', lowercase: true, trim: true },
    contactName: { type: String, required: true, trim: true, maxlength: 100 },
    phoneOrWhatsapp: { type: String, required: true, trim: true, maxlength: 40 },
    email: { type: String, default: '', trim: true, maxlength: 120 },
    notes: { type: String, default: '', trim: true, maxlength: 500 },
    targetLaunch: { type: String, default: '2027-02' },
  },
  { timestamps: true }
);

export const AdWaitlist =
  mongoose.models.AdWaitlist || mongoose.model('AdWaitlist', adWaitlistSchema);
