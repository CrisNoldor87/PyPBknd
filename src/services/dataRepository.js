import { isDbConnected } from '../config/db.js';
import { City } from '../models/City.js';
import { RestrictionRule } from '../models/RestrictionRule.js';
import { SEED_CITIES, SEED_RULES } from '../seeds/seedData.js';

export async function listCities() {
  if (isDbConnected()) {
    const docs = await City.find({ active: true }).sort({ displayOrder: 1, name: 1 }).lean();
    if (docs.length) return { cities: docs, dataSource: 'mongodb' };
  }
  const sorted = [...SEED_CITIES].sort((a, b) => a.displayOrder - b.displayOrder);
  return { cities: sorted, dataSource: 'seed-fallback' };
}

export async function getCityBySlug(slug) {
  const normalized = String(slug || '').toLowerCase().trim();
  if (isDbConnected()) {
    const doc = await City.findOne({ slug: normalized, active: true }).lean();
    if (doc) return { city: doc, dataSource: 'mongodb' };
  }
  const seed = SEED_CITIES.find((c) => c.slug === normalized) || null;
  return { city: seed, dataSource: seed ? 'seed-fallback' : 'none' };
}

export async function listRulesForCity(slug) {
  const normalized = String(slug || '').toLowerCase().trim();
  if (isDbConnected()) {
    const docs = await RestrictionRule.find({ citySlug: normalized, isActive: true }).lean();
    if (docs.length) return { rules: docs, dataSource: 'mongodb' };
  }
  const seeds = SEED_RULES.filter((r) => r.citySlug === normalized);
  return { rules: seeds, dataSource: 'seed-fallback' };
}
