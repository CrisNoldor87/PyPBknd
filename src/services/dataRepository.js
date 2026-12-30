import { isDbConnected } from '../config/db.js';
import { City } from '../models/City.js';
import { RestrictionRule } from '../models/RestrictionRule.js';
import { SEED_CITIES, SEED_RULES } from '../seeds/seedData.js';

const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutos

let citiesCache = { data: null, dataSource: 'none', fetchedAt: 0 };
let allRulesCache = { grouped: null, dataSource: 'none', fetchedAt: 0 };

function groupRulesByCity(rules) {
  const grouped = new Map();
  for (const rule of rules) {
    const slug = String(rule.citySlug || '').toLowerCase().trim();
    if (!grouped.has(slug)) grouped.set(slug, []);
    grouped.get(slug).push(rule);
  }
  return grouped;
}

export function invalidateDataCache() {
  citiesCache = { data: null, dataSource: 'none', fetchedAt: 0 };
  allRulesCache = { grouped: null, dataSource: 'none', fetchedAt: 0 };
}

export function getRepositoryCacheStats() {
  const now = Date.now();
  return {
    citiesCached: Boolean(citiesCache.data),
    citiesAgeSeconds: citiesCache.fetchedAt ? Math.round((now - citiesCache.fetchedAt) / 1000) : null,
    rulesCached: Boolean(allRulesCache.grouped),
    rulesAgeSeconds: allRulesCache.fetchedAt ? Math.round((now - allRulesCache.fetchedAt) / 1000) : null,
    dataSource: citiesCache.dataSource !== 'none' ? citiesCache.dataSource : allRulesCache.dataSource,
  };
}

export async function listCities({ forceRefresh = false } = {}) {
  const now = Date.now();
  if (!forceRefresh && citiesCache.data && now - citiesCache.fetchedAt < CACHE_TTL_MS) {
    return { cities: citiesCache.data, dataSource: citiesCache.dataSource };
  }

  if (isDbConnected()) {
    const docs = await City.find({ active: true }).sort({ displayOrder: 1, name: 1 }).lean();
    if (docs.length) {
      citiesCache = { data: docs, dataSource: 'mongodb', fetchedAt: now };
      return { cities: docs, dataSource: 'mongodb' };
    }
  }

  const sorted = [...SEED_CITIES].sort((a, b) => a.displayOrder - b.displayOrder);
  citiesCache = { data: sorted, dataSource: 'seed-fallback', fetchedAt: now };
  return { cities: sorted, dataSource: 'seed-fallback' };
}

export async function listAllActiveRulesGrouped({ forceRefresh = false } = {}) {
  const now = Date.now();
  if (!forceRefresh && allRulesCache.grouped && now - allRulesCache.fetchedAt < CACHE_TTL_MS) {
    return { grouped: allRulesCache.grouped, dataSource: allRulesCache.dataSource };
  }

  if (isDbConnected()) {
    const docs = await RestrictionRule.find({ isActive: true }).lean();
    if (docs.length) {
      const grouped = groupRulesByCity(docs);
      allRulesCache = { grouped, dataSource: 'mongodb', fetchedAt: now };
      return { grouped, dataSource: 'mongodb' };
    }
  }

  const grouped = groupRulesByCity(SEED_RULES);
  allRulesCache = { grouped, dataSource: 'seed-fallback', fetchedAt: now };
  return { grouped, dataSource: 'seed-fallback' };
}

export async function getCityBySlug(slug) {
  const normalized = String(slug || '').toLowerCase().trim();
  const { cities, dataSource } = await listCities();
  const found = cities.find((c) => c.slug === normalized) || null;
  if (found) return { city: found, dataSource };
  return { city: null, dataSource: 'none' };
}

export async function listRulesForCity(slug) {
  const normalized = String(slug || '').toLowerCase().trim();
  const { grouped, dataSource } = await listAllActiveRulesGrouped();
  return { rules: grouped.get(normalized) || [], dataSource };
}
