import { z } from 'zod';

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
const timeRegex = /^\d{2}:\d{2}$/;

const timeWindowSchema = z.object({
  start: z.string().regex(timeRegex, 'Formato de hora inválido (HH:mm)'),
  end: z.string().regex(timeRegex, 'Formato de hora inválido (HH:mm)'),
  label: z.string().max(80).optional(),
});

const suspensionSchema = z.object({
  from: z.string().regex(dateRegex, 'Fecha inicio inválida (YYYY-MM-DD)'),
  to: z.string().regex(dateRegex, 'Fecha fin inválida (YYYY-MM-DD)'),
  reason: z.string().max(140).optional(),
});

export const checkPlateQuerySchema = z.object({
  plate: z
    .string({ required_error: 'El parámetro query "plate" es obligatorio.' })
    .trim()
    .min(1, 'El parámetro query "plate" es obligatorio.')
    .max(12, 'La placa no puede superar 12 caracteres.'),
  vehicleType: z
    .enum(['particular', 'moto', 'taxi', 'publico', 'carga'])
    .optional()
    .default('particular'),
  date: z
    .string()
    .regex(dateRegex, 'Fecha inválida; usa el formato YYYY-MM-DD.')
    .optional(),
});

export const scheduleQuerySchema = z.object({
  days: z.coerce.number().int().min(1).max(31).optional().default(14),
  vehicleType: z.enum(['particular', 'moto', 'taxi', 'publico', 'carga']).optional(),
});

export const yearParamSchema = z.object({
  year: z.coerce.number().int().min(2000).max(2100),
});

export const upsertRuleBodySchema = z.object({
  citySlug: z.string().trim().min(2).max(50).toLowerCase(),
  vehicleType: z.enum(['particular', 'moto', 'taxi', 'publico', 'carga']),
  vehicleLabel: z.string().trim().min(2).max(80),
  patternType: z.enum(['weekday_map', 'odd_even_day', 'weekly_cycle']),
  digitPosition: z.enum(['last', 'first']).optional().default('last'),
  activeDays: z.array(z.number().int().min(0).max(6)).optional(),
  timeWindows: z.array(timeWindowSchema).optional(),
  timeWindowsByDay: z.record(z.string(), z.array(timeWindowSchema)).optional(),
  weekdayDigits: z.record(z.string(), z.array(z.number().int().min(0).max(9))).optional(),
  oddDayDigits: z.array(z.number().int().min(0).max(9)).optional(),
  evenDayDigits: z.array(z.number().int().min(0).max(9)).optional(),
  cycleAnchorDate: z.string().regex(dateRegex).nullable().optional(),
  cyclePairs: z.array(z.array(z.number().int().min(0).max(9))).optional(),
  saturdayMirrorsMonday: z.boolean().optional(),
  exemptOnHolidays: z.boolean().optional(),
  exemptOnWeekends: z.boolean().optional(),
  suspensions: z.array(suspensionSchema).optional(),
  decreeCode: z.string().max(120).optional(),
  validFrom: z.string().regex(dateRegex).optional(),
  validTo: z.string().regex(dateRegex).nullable().optional(),
  notes: z.string().max(600).optional(),
  exceptions: z.array(z.string().max(160)).optional(),
  sourceUrl: z.string().url().or(z.literal('')).optional(),
  dataStatus: z.enum(['verified_decree', 'reference_seed', 'pending_review']).optional(),
});

export const consultationBodySchema = z.object({
  caseType: z.enum([
    'accidente_solo_danos',
    'accidente_lesionados',
    'multa_injustificada',
    'pelea_al_volante',
    'inmovilizacion_patios',
    'otro_impase',
  ]),
  citySlug: z.string().trim().min(2).max(50).toLowerCase().optional().default('pasto'),
  description: z
    .string({ required_error: 'Describe brevemente tu situación para generar la orientación.' })
    .trim()
    .min(10, 'Cuéntanos al menos 10 caracteres sobre tu caso para orientarte mejor.')
    .max(1200, 'La descripción no puede superar 1200 caracteres.'),
  hasEvidence: z.boolean().optional().default(false),
  hasInjuries: z.boolean().optional().default(false),
  isPhotoDetection: z.boolean().optional().default(false),
  contactName: z.string().trim().max(100).optional().default(''),
  contactEmail: z.string().trim().email('Correo inválido.').or(z.literal('')).optional().default(''),
});

export const adWaitlistBodySchema = z.object({
  businessName: z
    .string({ required_error: 'Ingresa el nombre de tu negocio o empresa.' })
    .trim()
    .min(2, 'El nombre del negocio debe tener al menos 2 caracteres.')
    .max(120),
  category: z.enum([
    'academia_conduccion',
    'taller_serviteca',
    'lavadero_detailing',
    'tramitacion_cda_soat',
    'gruas_parqueaderos',
    'repuestos_accesorios',
    'otro_movilidad',
  ]),
  citySlug: z.string().trim().min(2).max(50).toLowerCase().optional().default('pasto'),
  contactName: z.string().trim().min(2, 'Ingresa tu nombre de contacto.').max(100),
  phoneOrWhatsapp: z.string().trim().min(7, 'Ingresa un teléfono o WhatsApp válido.').max(40),
  email: z.string().trim().email('Correo inválido.').or(z.literal('')).optional().default(''),
  notes: z.string().trim().max(500).optional().default(''),
});

export const trafficReportBodySchema = z.object({
  title: z.string().trim().min(4, 'Ingresa un título corto del reporte (mín. 4 caracteres).').max(120),
  category: z.enum(['trancon', 'desfile', 'obra', 'bloqueo', 'alerta']),
  severity: z.enum(['critico', 'moderado', 'preventivo']).optional().default('moderado'),
  sector: z.string().trim().min(3, 'Indica el sector o calle en Pasto.').max(120),
  description: z.string().trim().min(8, 'Describe brevemente la situación vial.').max(500),
  // Bounding box seguro para el área urbana y accesos de San Juan de Pasto
  lat: z.coerce.number().min(1.14, 'Coordenada fuera de Pasto').max(1.30, 'Coordenada fuera de Pasto'),
  lng: z.coerce.number().min(-77.36, 'Coordenada fuera de Pasto').max(-77.20, 'Coordenada fuera de Pasto'),
  alternateRoute: z.string().trim().max(220).optional().default(''),
  reporterName: z.string().trim().max(60).optional().default(''),
});

export function validateQuery(schema) {
  return (req, res, next) => {
    const parsed = schema.safeParse(req.query);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Parámetros de consulta inválidos.',
        details: parsed.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
      });
    }
    req.validatedQuery = parsed.data;
    return next();
  };
}

export function validateParams(schema) {
  return (req, res, next) => {
    const parsed = schema.safeParse(req.params);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Parámetros de ruta inválidos.',
      });
    }
    req.validatedParams = parsed.data;
    return next();
  };
}

export function validateBody(schema) {
  return (req, res, next) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Cuerpo de la solicitud inválido.',
        details: parsed.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
      });
    }
    req.validatedBody = parsed.data;
    return next();
  };
}
