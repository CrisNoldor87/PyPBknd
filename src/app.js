import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import routes from './routes/index.js';

function parseAllowedOrigins(rawOrigin) {
  return String(rawOrigin || '')
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}

export function createApp() {
  const app = express();
  const allowedOrigins = parseAllowedOrigins(env.corsOrigin);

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
  app.use(morgan('dev'));

  app.get('/', (req, res) => {
    res.json({
      name: 'PyP Lounge API',
      description:
        'Pico y Placa Colombia (énfasis en San Juan de Pasto), clima e indicadores económicos.',
      docs: '/api/health',
    });
  });

  // Ruta canónica /api y alias raíz para compatibilidad si VITE_API_URL omite /api
  app.use('/api', routes);
  app.use('/', routes);

  // 404
  app.use((req, res) => {
    res.status(404).json({ error: `Ruta no encontrada: ${req.originalUrl}` });
  });

  // Error handler
  app.use((err, req, res, _next) => {
    console.error('[API Error]', err);
    res.status(err.status || 500).json({
      error: env.nodeEnv === 'production' ? 'Error interno del servidor.' : err.message,
    });
  });

  return app;
}
