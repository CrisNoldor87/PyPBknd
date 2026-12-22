import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import routes from './routes/index.js';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.corsOrigin.split(',').map((o) => o.trim()),
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(morgan('dev'));

  app.get('/', (req, res) => {
    res.json({
      name: 'PyP Lounge API',
      description: 'Pico y Placa Colombia (énfasis en San Juan de Pasto), clima e indicadores económicos.',
      docs: '/api/health',
    });
  });

  app.use('/api', routes);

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
