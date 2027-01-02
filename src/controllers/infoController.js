import { getCityBySlug, invalidateDataCache } from '../services/dataRepository.js';
import { getWeatherForCity } from '../services/weatherService.js';
import { getEconomySnapshot } from '../services/economyService.js';
import { getColombianHolidays } from '../services/holidayService.js';
import { getPastoHubData } from '../services/pastoHubService.js';
import { getTrafficRegulationsData } from '../services/regulationsService.js';
import {
  getConsultationCatalog,
  createConsultationReport,
  registerAdWaitlist,
} from '../services/consultationService.js';
import {
  getPastoLiveTraffic,
  createPastoTrafficReport,
} from '../services/trafficService.js';
import { isDbConnected } from '../config/db.js';
import { RestrictionRule } from '../models/RestrictionRule.js';
import { runFullSync } from '../services/syncService.js';

export async function getWeather(req, res, next) {
  try {
    const { slug } = req.params;
    const { city } = await getCityBySlug(slug);
    if (!city) {
      return res.status(404).json({ error: `Ciudad "${slug}" no encontrada.` });
    }
    const weather = await getWeatherForCity(city);
    res.json({ city: { slug: city.slug, name: city.name }, weather });
  } catch (error) {
    next(error);
  }
}

export async function getEconomy(req, res, next) {
  try {
    const refresh = req.query.refresh === 'true';
    const data = await getEconomySnapshot({ forceRefresh: refresh });
    res.json(data);
  } catch (error) {
    next(error);
  }
}

export function getHolidays(req, res) {
  const year = req.validatedParams?.year ?? Number(req.params.year || new Date().getFullYear());
  if (!Number.isInteger(year) || year < 2000 || year > 2100) {
    return res.status(400).json({ error: 'Año inválido.' });
  }
  res.json({ year, holidays: getColombianHolidays(year) });
}

export async function getPastoEvents(req, res, next) {
  try {
    const hub = await getPastoHubData();
    return res.json(hub);
  } catch (error) {
    next(error);
  }
}

export function getRegulations(req, res) {
  res.json(getTrafficRegulationsData());
}

export function getConsultationGuides(req, res) {
  res.json(getConsultationCatalog());
}

export async function postConsultation(req, res, next) {
  try {
    const result = await createConsultationReport(req.validatedBody || req.body);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}

export async function postAdWaitlist(req, res, next) {
  try {
    const result = await registerAdWaitlist(req.validatedBody || req.body);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}

export async function getPastoTraffic(req, res, next) {
  try {
    const data = await getPastoLiveTraffic();
    res.json(data);
  } catch (error) {
    next(error);
  }
}

export async function postPastoTrafficReport(req, res, next) {
  try {
    const result = await createPastoTrafficReport(req.validatedBody || req.body);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}

export async function upsertRule(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({
        error: 'MongoDB no está conectado. Configura MONGODB_URI para guardar cambios de decretos.',
      });
    }

    const payload = req.validatedBody || req.body;
    const updated = await RestrictionRule.findOneAndUpdate(
      { citySlug: payload.citySlug.toLowerCase(), vehicleType: payload.vehicleType },
      {
        $set: {
          ...payload,
          citySlug: payload.citySlug.toLowerCase(),
          lastVerifiedAt: new Date(),
          isActive: true,
        },
      },
      { upsert: true, new: true, runValidators: true }
    );

    invalidateDataCache();
    res.json({ ok: true, rule: updated });
  } catch (error) {
    next(error);
  }
}

export async function triggerSync(req, res, next) {
  try {
    const result = await runFullSync();
    res.json({ ok: true, ...result });
  } catch (error) {
    next(error);
  }
}
