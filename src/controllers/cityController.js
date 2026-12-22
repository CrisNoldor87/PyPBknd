import { listCities, getCityBySlug, listRulesForCity } from '../services/dataRepository.js';
import {
  getBogotaNow,
  addDaysToDateStr,
  evaluateRuleForDate,
  checkPlateAgainstRule,
} from '../services/pypEngine.js';
import { getWeatherForCity } from '../services/weatherService.js';

export async function getCities(req, res, next) {
  try {
    const nowInfo = getBogotaNow();
    const { cities, dataSource } = await listCities();

    const enriched = await Promise.all(
      cities.map(async (city) => {
        const { rules } = await listRulesForCity(city.slug);
        const today = rules.map((r) => evaluateRuleForDate(r, nowInfo.dateStr, nowInfo));
        return {
          ...city,
          todaySummary: today,
        };
      })
    );

    res.json({
      now: nowInfo,
      dataSource,
      count: enriched.length,
      cities: enriched,
    });
  } catch (error) {
    next(error);
  }
}

export async function getCityDetail(req, res, next) {
  try {
    const { slug } = req.params;
    const { city, dataSource } = await getCityBySlug(slug);
    if (!city) {
      return res.status(404).json({ error: `Ciudad "${slug}" no encontrada.` });
    }

    const nowInfo = getBogotaNow();
    const { rules } = await listRulesForCity(city.slug);
    const today = rules.map((r) => evaluateRuleForDate(r, nowInfo.dateStr, nowInfo));

    const upcoming = [];
    for (let i = 0; i < 7; i++) {
      const dateStr = addDaysToDateStr(nowInfo.dateStr, i);
      upcoming.push({
        date: dateStr,
        items: rules.map((r) => evaluateRuleForDate(r, dateStr, nowInfo)),
      });
    }

    const weather = await getWeatherForCity(city);

    res.json({
      now: nowInfo,
      dataSource,
      city,
      today,
      upcoming,
      weather,
    });
  } catch (error) {
    next(error);
  }
}

export async function checkPlate(req, res, next) {
  try {
    const { slug } = req.params;
    const { plate, vehicleType = 'particular', date } = req.query;

    if (!plate) {
      return res.status(400).json({ error: 'El parámetro query "plate" es obligatorio.' });
    }

    const { city } = await getCityBySlug(slug);
    if (!city) {
      return res.status(404).json({ error: `Ciudad "${slug}" no encontrada.` });
    }

    const { rules } = await listRulesForCity(city.slug);
    const rule =
      rules.find((r) => r.vehicleType === vehicleType) || rules[0];

    if (!rule) {
      return res.status(404).json({
        error: `No hay reglas registradas para ${city.name}.`,
      });
    }

    const result = checkPlateAgainstRule(rule, plate, date || null);
    if (!result.valid) {
      return res.status(400).json({ error: result.error });
    }

    res.json({
      city: { slug: city.slug, name: city.name, department: city.department },
      ...result,
    });
  } catch (error) {
    next(error);
  }
}

export async function getCitySchedule(req, res, next) {
  try {
    const { slug } = req.params;
    const days = Math.min(Math.max(Number(req.query.days || 14), 1), 31);
    const vehicleType = req.query.vehicleType || null;

    const { city } = await getCityBySlug(slug);
    if (!city) {
      return res.status(404).json({ error: `Ciudad "${slug}" no encontrada.` });
    }

    const nowInfo = getBogotaNow();
    const { rules } = await listRulesForCity(city.slug);
    const filteredRules = vehicleType
      ? rules.filter((r) => r.vehicleType === vehicleType)
      : rules;

    const schedule = [];
    for (let i = 0; i < days; i++) {
      const dateStr = addDaysToDateStr(nowInfo.dateStr, i);
      schedule.push({
        date: dateStr,
        entries: filteredRules.map((r) => evaluateRuleForDate(r, dateStr, nowInfo)),
      });
    }

    res.json({
      city: { slug: city.slug, name: city.name },
      now: nowInfo,
      days,
      schedule,
    });
  } catch (error) {
    next(error);
  }
}
