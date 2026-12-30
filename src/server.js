import mongoose from 'mongoose';
import { env } from './config/env.js';
import { connectDatabase } from './config/db.js';
import { createApp } from './app.js';
import { startScheduledJobs, stopScheduledJobs } from './services/syncService.js';

async function bootstrap() {
  await connectDatabase();

  const app = createApp();
  const server = app.listen(env.port, () => {
    console.log(`[PyP Lounge API] Escuchando en http://localhost:${env.port}`);
  });

  startScheduledJobs();

  let shuttingDown = false;
  const shutdown = async (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`[Shutdown] Señal ${signal} recibida. Cerrando servidor...`);

    stopScheduledJobs();

    const forceExitTimer = setTimeout(() => {
      console.error('[Shutdown] Tiempo de espera agotado; forzando salida.');
      process.exit(1);
    }, 8000);
    forceExitTimer.unref();

    server.close(async () => {
      try {
        if (mongoose.connection.readyState !== 0) {
          await mongoose.disconnect();
        }
        console.log('[Shutdown] Conexiones cerradas correctamente.');
        process.exit(0);
      } catch (err) {
        console.error('[Shutdown] Error cerrando MongoDB:', err.message);
        process.exit(1);
      }
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

bootstrap().catch((err) => {
  console.error('[Bootstrap Error]', err);
  process.exit(1);
});
