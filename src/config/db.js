import mongoose from 'mongoose';
import { env } from './env.js';

let dbConnected = false;

export async function connectDatabase() {
  try {
    mongoose.set('strictQuery', true);
    await mongoose.connect(env.mongoUri, {
      serverSelectionTimeoutMS: 4000,
    });
    dbConnected = true;
    console.log(`[MongoDB] Conectado correctamente a ${mongoose.connection.name}`);
  } catch (error) {
    dbConnected = false;
    console.warn(
      `[MongoDB] No disponible (${error.message}). El servidor continuará en modo lectura de respaldo hasta que configures MONGODB_URI.`
    );
  }

  mongoose.connection.on('disconnected', () => {
    dbConnected = false;
  });

  mongoose.connection.on('connected', () => {
    dbConnected = true;
  });

  return dbConnected;
}

export function isDbConnected() {
  return dbConnected && mongoose.connection.readyState === 1;
}
