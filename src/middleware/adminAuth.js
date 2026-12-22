import { env } from '../config/env.js';

export function requireAdminKey(req, res, next) {
  const key = req.headers['x-admin-key'];
  if (!key || key !== env.adminApiKey) {
    return res.status(401).json({
      error: 'No autorizado. Envía un header x-admin-key válido.',
    });
  }
  return next();
}
