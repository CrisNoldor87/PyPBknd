import mongoose from 'mongoose';

const consultationSchema = new mongoose.Schema(
  {
    ticketCode: { type: String, required: true, unique: true, index: true },
    caseType: {
      type: String,
      required: true,
      enum: [
        'accidente_solo_danos',
        'accidente_lesionados',
        'multa_injustificada',
        'pelea_al_volante',
        'inmovilizacion_patios',
        'otro_impase',
      ],
    },
    citySlug: { type: String, default: 'pasto', lowercase: true, trim: true },
    description: { type: String, required: true, trim: true, maxlength: 1200 },
    hasEvidence: { type: Boolean, default: false },
    hasInjuries: { type: Boolean, default: false },
    isPhotoDetection: { type: Boolean, default: false },
    contactName: { type: String, default: '', trim: true, maxlength: 100 },
    contactEmail: { type: String, default: '', trim: true, maxlength: 120 },
    status: { type: String, default: 'orientado', enum: ['orientado', 'en_revision', 'cerrado'] },
  },
  { timestamps: true }
);

export const Consultation =
  mongoose.models.Consultation || mongoose.model('Consultation', consultationSchema);
