import { Router } from 'express';
import { isSupabaseConfigured } from '../config/env.js';
import { checkDatabaseHealth } from '../lib/supabase.js';

export const healthRouter = Router();

healthRouter.get('/', async (_req, res, next) => {
  try {
    const dbStatus = await checkDatabaseHealth();
    res.status(200).json({
      status: 'ok',
      service: 'student-dossier-api',
      timestamp: new Date().toISOString(),
      database: {
        configured: isSupabaseConfigured(),
        status: dbStatus,
      },
    });
  } catch (err) {
    next(err);
  }
});
