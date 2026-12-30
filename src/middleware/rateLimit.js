import { rateLimit } from 'express-rate-limit';

export const publicApiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minuto
  limit: 180,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    error: 'Demasiadas solicitudes. Espera unos segundos e intenta nuevamente.',
  },
});

export const adminApiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  limit: 40,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    error: 'Límite de solicitudes administrativas alcanzado. Intenta más tarde.',
  },
});
