import cron from 'node-cron';
import { env } from '../config/env.js';
import { getEconomySnapshot } from './economyService.js';
import { getWeatherForCity } from './weatherService.js';
import { listCities } from './dataRepository.js';

export async function runFullSync() {
  const startedAt = new Date().toISOString();
  const economy = await getEconomySnapshot({ forceRefresh: true });

  // Priorizar Pasto y ciudades principales para no saturar APIs
  const { cities } = await listCities();
  const priority = cities.slice(0, 4);
  const weatherResults = await Promise.allSettled(
    priority.map((city) => getWeatherForCity(city, { forceRefresh: true }))
  );

  return {
    startedAt,
    finishedAt: new Date().toISOString(),
    economyStatus: economy.cacheStatus,
    weatherSynced: weatherResults.filter((r) => r.status === 'fulfilled').length,
  };
}

export function startScheduledJobs() {
  if (!env.enableCron) {
    console.log('[Cron] Tareas programadas deshabilitadas por ENABLE_CRON=false');
    return;
  }

  // Clima de ciudades prioritarias cada 30 minutos
  cron.schedule('*/30 * * * *', async () => {
    try {
      const { cities } = await listCities();
      const pasto = cities.find((c) => c.slug === 'pasto');
      if (pasto) await getWeatherForCity(pasto, { forceRefresh: true });
    } catch (err) {
      console.warn('[Cron] Error actualizando clima:', err.message);
    }
  });

  // Indicadores económicos y TRM cada 3 horas
  cron.schedule('0 */3 * * *', async () => {
    try {
      await getEconomySnapshot({ forceRefresh: true });
      console.log('[Cron] Indicadores económicos actualizados');
    } catch (err) {
      console.warn('[Cron] Error actualizando economía:', err.message);
    }
  });

  console.log('[Cron] Jobs activos: clima Pasto (30 min) y economía/TRM (3 h)');
}
