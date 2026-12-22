import { isDbConnected } from '../config/db.js';
import { WeatherSnapshot } from '../models/WeatherSnapshot.js';

const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutos
const memoryCache = new Map();

const WEATHER_CODE_LABELS = {
  0: 'Despejado',
  1: 'Mayormente despejado',
  2: 'Parcialmente nublado',
  3: 'Nublado',
  45: 'Neblina',
  48: 'Neblina helada',
  51: 'Llovizna ligera',
  53: 'Llovizna moderada',
  55: 'Llovizna densa',
  61: 'Lluvia ligera',
  63: 'Lluvia moderada',
  65: 'Lluvia fuerte',
  80: 'Chubascos ligeros',
  81: 'Chubascos moderados',
  82: 'Chubascos intensos',
  95: 'Tormenta eléctrica',
  96: 'Tormenta con granizo',
  99: 'Tormenta fuerte',
};

function labelFromCode(code) {
  return WEATHER_CODE_LABELS[code] || 'Variable';
}

export async function getWeatherForCity(city, { forceRefresh = false } = {}) {
  const now = Date.now();

  if (!forceRefresh) {
    if (isDbConnected()) {
      const cached = await WeatherSnapshot.findOne({ citySlug: city.slug }).lean();
      if (cached && now - new Date(cached.fetchedAt).getTime() < CACHE_TTL_MS) {
        return { ...cached, cacheStatus: 'hit-mongo' };
      }
    } else {
      const cached = memoryCache.get(city.slug);
      if (cached && now - new Date(cached.fetchedAt).getTime() < CACHE_TTL_MS) {
        return { ...cached, cacheStatus: 'hit-memory' };
      }
    }
  }

  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.searchParams.set('latitude', String(city.coordinates.lat));
  url.searchParams.set('longitude', String(city.coordinates.lng));
  url.searchParams.set(
    'current',
    'temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,wind_speed_10m,is_day'
  );
  url.searchParams.set('hourly', 'temperature_2m,precipitation_probability,weather_code');
  url.searchParams.set(
    'daily',
    'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max'
  );
  url.searchParams.set('forecast_days', '5');
  url.searchParams.set('timezone', 'America/Bogota');

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const response = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);

    if (!response.ok) {
      throw new Error(`Open-Meteo HTTP ${response.status}`);
    }

    const data = await response.json();
    const current = data.current || {};

    // Próximas 12 horas a partir de la hora actual
    const currentHourPrefix = String(current.time || '').slice(0, 13);
    const hourlyTimes = data.hourly?.time || [];
    let startIdx = hourlyTimes.findIndex((t) => t.startsWith(currentHourPrefix));
    if (startIdx < 0) startIdx = 0;

    const hourly = hourlyTimes.slice(startIdx, startIdx + 12).map((time, idx) => {
      const i = startIdx + idx;
      return {
        time,
        temperature: Math.round(data.hourly.temperature_2m[i]),
        precipitationProbability: data.hourly.precipitation_probability?.[i] ?? 0,
        weatherCode: data.hourly.weather_code?.[i] ?? 0,
      };
    });

    const daily = (data.daily?.time || []).map((date, i) => ({
      date,
      tempMin: Math.round(data.daily.temperature_2m_min[i]),
      tempMax: Math.round(data.daily.temperature_2m_max[i]),
      precipitationProbabilityMax: data.daily.precipitation_probability_max?.[i] ?? 0,
      weatherCode: data.daily.weather_code?.[i] ?? 0,
      condition: labelFromCode(data.daily.weather_code?.[i] ?? 0),
    }));

    const payload = {
      citySlug: city.slug,
      current: {
        temperature: Math.round(current.temperature_2m ?? 0),
        apparentTemperature: Math.round(current.apparent_temperature ?? 0),
        humidity: Math.round(current.relative_humidity_2m ?? 0),
        windSpeed: Math.round(current.wind_speed_10m ?? 0),
        precipitation: Number((current.precipitation ?? 0).toFixed(1)),
        weatherCode: current.weather_code ?? 0,
        condition: labelFromCode(current.weather_code ?? 0),
        isDay: Boolean(current.is_day),
      },
      hourly,
      daily,
      source: 'Open-Meteo',
      fetchedAt: new Date(),
    };

    memoryCache.set(city.slug, payload);

    if (isDbConnected()) {
      await WeatherSnapshot.findOneAndUpdate(
        { citySlug: city.slug },
        { $set: payload },
        { upsert: true, new: true }
      );
    }

    return { ...payload, cacheStatus: 'live' };
  } catch (error) {
    // Fallback a último registro guardado
    if (isDbConnected()) {
      const stale = await WeatherSnapshot.findOne({ citySlug: city.slug }).lean();
      if (stale) return { ...stale, cacheStatus: 'stale-mongo', warning: error.message };
    }
    const staleMem = memoryCache.get(city.slug);
    if (staleMem) return { ...staleMem, cacheStatus: 'stale-memory', warning: error.message };

    return {
      citySlug: city.slug,
      current: null,
      hourly: [],
      daily: [],
      source: 'Open-Meteo',
      fetchedAt: new Date(),
      cacheStatus: 'unavailable',
      warning: error.message,
    };
  }
}
