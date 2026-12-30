import mongoose from 'mongoose';

const timeWindowSchema = new mongoose.Schema(
  {
    start: { type: String, required: true }, // HH:mm
    end: { type: String, required: true }, // HH:mm
    label: { type: String, default: '' },
  },
  { _id: false }
);

const suspensionSchema = new mongoose.Schema(
  {
    from: { type: String, required: true }, // YYYY-MM-DD (inclusive)
    to: { type: String, required: true }, // YYYY-MM-DD (inclusive)
    reason: { type: String, default: 'Suspensión temporal decretada' },
  },
  { _id: false }
);

const restrictionRuleSchema = new mongoose.Schema(
  {
    citySlug: { type: String, required: true, index: true, lowercase: true, trim: true },
    vehicleType: {
      type: String,
      required: true,
      enum: ['particular', 'moto', 'taxi', 'publico', 'carga'],
      index: true,
    },
    vehicleLabel: { type: String, required: true },
    patternType: {
      type: String,
      required: true,
      enum: ['weekday_map', 'odd_even_day', 'weekly_cycle'],
    },
    digitPosition: {
      type: String,
      enum: ['last', 'first'],
      default: 'last',
    },
    activeDays: {
      // 0 = domingo, 1 = lunes, ..., 6 = sábado
      type: [Number],
      default: [1, 2, 3, 4, 5],
    },
    timeWindows: {
      type: [timeWindowSchema],
      default: [],
    },
    // Opcional: sobrescribir franjas horarias por día de la semana (ej. "6": [{ start: "09:00", end: "13:00" }])
    timeWindowsByDay: {
      type: Map,
      of: [timeWindowSchema],
      default: undefined,
    },
    // Para patternType === 'weekday_map': { "1": [1,2], "2": [3,4], ... }
    weekdayDigits: {
      type: Map,
      of: [Number],
      default: undefined,
    },
    // Para patternType === 'odd_even_day' (ej. Bogotá)
    oddDayDigits: {
      type: [Number],
      default: undefined,
    },
    evenDayDigits: {
      type: [Number],
      default: undefined,
    },
    // Para patternType === 'weekly_cycle' (ej. Pasto: rotación semanal)
    cycleAnchorDate: { type: String, default: null }, // YYYY-MM-DD (debe ser lunes)
    cyclePairs: {
      type: [[Number]],
      default: undefined,
    },
    saturdayMirrorsMonday: { type: Boolean, default: false },
    exemptOnHolidays: { type: Boolean, default: true },
    exemptOnWeekends: { type: Boolean, default: true },
    // Suspensiones temporales oficiales (ej. fin de año, decretos especiales)
    suspensions: {
      type: [suspensionSchema],
      default: [],
    },
    decreeCode: { type: String, default: '' },
    validFrom: { type: String, default: '2026-01-01' },
    validTo: { type: String, default: null },
    notes: { type: String, default: '' },
    exceptions: { type: [String], default: [] },
    sourceUrl: { type: String, default: '' },
    dataStatus: {
      type: String,
      enum: ['verified_decree', 'reference_seed', 'pending_review'],
      default: 'reference_seed',
    },
    lastVerifiedAt: { type: Date, default: Date.now },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

restrictionRuleSchema.index({ citySlug: 1, vehicleType: 1, isActive: 1 });

export const RestrictionRule =
  mongoose.models.RestrictionRule || mongoose.model('RestrictionRule', restrictionRuleSchema);
