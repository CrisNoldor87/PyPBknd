import { Router } from 'express';
import {
  getCities,
  getCityDetail,
  checkPlate,
  getCitySchedule,
} from '../controllers/cityController.js';
import {
  getWeather,
  getEconomy,
  getHolidays,
  getPastoEvents,
  upsertRule,
  triggerSync,
} from '../controllers/infoController.js';
import { requireAdminKey } from '../middleware/adminAuth.js';
import { isDbConnected } from '../config/db.js';
import { getBogotaNow } from '../services/pypEngine.js';

const router = Router();

router.get('/health', (req, res) => {
  res.json({
    service: 'PyP Lounge API',
    status: 'ok',
    mongoConnected: isDbConnected(),
    now: getBogotaNow(),
  });
});

router.get('/cities', getCities);
router.get('/cities/:slug', getCityDetail);
router.get('/cities/:slug/check', checkPlate);
router.get('/cities/:slug/schedule', getCitySchedule);

router.get('/weather/:slug', getWeather);
router.get('/economy', getEconomy);
router.get('/holidays/:year', getHolidays);
router.get('/events/pasto', getPastoEvents);

router.post('/admin/rules', requireAdminKey, upsertRule);
router.post('/admin/sync', requireAdminKey, triggerSync);

export default router;
