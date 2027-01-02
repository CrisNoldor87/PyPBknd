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
  getRegulations,
  getConsultationGuides,
  postConsultation,
  postAdWaitlist,
  getPastoTraffic,
  postPastoTrafficReport,
  upsertRule,
  triggerSync,
} from '../controllers/infoController.js';
import { requireAdminKey } from '../middleware/adminAuth.js';
import { adminApiLimiter } from '../middleware/rateLimit.js';
import {
  validateQuery,
  validateParams,
  validateBody,
  checkPlateQuerySchema,
  scheduleQuerySchema,
  yearParamSchema,
  upsertRuleBodySchema,
  consultationBodySchema,
  adWaitlistBodySchema,
  trafficReportBodySchema,
} from '../middleware/validate.js';
import { isDbConnected } from '../config/db.js';
import { getBogotaNow } from '../services/pypEngine.js';
import { getRepositoryCacheStats } from '../services/dataRepository.js';
import { getEconomyFreshness } from '../services/economyService.js';

const router = Router();
const STARTED_AT = Date.now();

router.get('/health', (req, res) => {
  res.json({
    service: 'PyP Lounge API',
    version: '1.1.0',
    status: 'ok',
    uptimeSeconds: Math.round((Date.now() - STARTED_AT) / 1000),
    mongoConnected: isDbConnected(),
    cache: getRepositoryCacheStats(),
    economy: getEconomyFreshness(),
    now: getBogotaNow(),
  });
});

router.get('/cities', getCities);
router.get('/cities/:slug', getCityDetail);
router.get('/cities/:slug/check', validateQuery(checkPlateQuerySchema), checkPlate);
router.get('/cities/:slug/schedule', validateQuery(scheduleQuerySchema), getCitySchedule);

router.get('/weather/:slug', getWeather);
router.get('/economy', getEconomy);
router.get('/holidays/:year', validateParams(yearParamSchema), getHolidays);
router.get('/events/pasto', getPastoEvents);
router.get('/pasto/hub', getPastoEvents);
router.get('/regulations', getRegulations);
router.get('/consultations/guides', getConsultationGuides);
router.post('/consultations', validateBody(consultationBodySchema), postConsultation);
router.post('/ads/waitlist', validateBody(adWaitlistBodySchema), postAdWaitlist);
router.get('/traffic/pasto', getPastoTraffic);
router.post('/traffic/pasto/report', validateBody(trafficReportBodySchema), postPastoTrafficReport);

router.post(
  '/admin/rules',
  adminApiLimiter,
  requireAdminKey,
  validateBody(upsertRuleBodySchema),
  upsertRule
);
router.post('/admin/sync', adminApiLimiter, requireAdminKey, triggerSync);

export default router;
