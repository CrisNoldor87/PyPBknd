import mongoose from 'mongoose';
import { connectDatabase } from '../config/db.js';
import { City } from '../models/City.js';
import { RestrictionRule } from '../models/RestrictionRule.js';
import { SEED_CITIES, SEED_RULES } from './seedData.js';

async function run() {
  const connected = await connectDatabase();
  if (!connected) {
    console.error('[Seed] No se pudo conectar a MongoDB. Verifica MONGODB_URI en .env');
    process.exit(1);
  }

  for (const city of SEED_CITIES) {
    await City.findOneAndUpdate(
      { slug: city.slug },
      { $set: city },
      { upsert: true, new: true }
    );
  }

  for (const rule of SEED_RULES) {
    await RestrictionRule.findOneAndUpdate(
      { citySlug: rule.citySlug, vehicleType: rule.vehicleType },
      { $set: { ...rule, isActive: true, lastVerifiedAt: new Date() } },
      { upsert: true, new: true }
    );
  }

  console.log(
    `[Seed] Completado: ${SEED_CITIES.length} ciudades y ${SEED_RULES.length} reglas cargadas.`
  );
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error('[Seed] Error:', err);
  process.exit(1);
});
