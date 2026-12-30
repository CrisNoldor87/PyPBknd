import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import routes from './routes/index.js';
import { publicApiLimiter } from './middleware/rateLimit.js';

function parseAllowedOrigins(rawOrigin) {
  return String(rawOrigin || '')
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}

export function createApp() {
  const app = express();
  const allowedOrigins = parseAllowedOrigins(env.corsOrigin);

  // Render/Vercel detrás de reverse proxy
  app.set('trust proxy', 1);

  app.use(helmet());
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        const normalized = origin.replace(/\/+$/, '');
        if (!allowedOrigins.length || allowedOrigins.includes('*') || allowedOrigins.includes(normalized)) {
          return callback(null, true);
        }
        return callback(null, false);
      },
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));
  if (env.nodeEnv !== 'test') {
    app.use(morgan('dev'));
  }

  app.get('/', (req, res) => {
    res.json({
      name: 'PyP Lounge API',
      description:
        'Pico y Placa Colombia (énfasis en San Juan de Pasto), clima e indicadores económicos.',
      docs: '/api/health',
    });
  });

  // Rate limit global de protección para rutas públicas
  app.use('/api', publicApiLimiter, routes);

  // Alias raíz de compatibilidad (marcado como deprecado para migración limpia a /api)
  app.use(
    '/',
    publicApiLimiter,
    (req, res, next) => {
      res.setHeader('X-Deprecated-Base', 'Usa el prefijo /api en VITE_API_URL');
      next();
    },
    routes
  );

  // 404
  app.use((req, res) => {
    res.status(404).json({ error: `Ruta no encontrada: ${req.originalUrl}` });
  });

  // Error handler
  app.use((err, req, res, _next) => {
    if (env.nodeEnv !== 'test') {
      console.error('[API Error]', err);
    }
    res.status(err.status || 500).json({
      error: env.nodeEnv === 'production' ? 'Error interno del servidor.' : err.message,
    });
  });

  return app;
}
