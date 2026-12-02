import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { env, isSupabaseConfigured } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';
import type { Database } from '../types/database.js';

let cachedClient: SupabaseClient<Database> | null = null;

/**
 * Returns a server-only Supabase admin client using SUPABASE_SERVICE_ROLE_KEY.
 * Never expose this client or its key to browser bundles.
 */
export function getSupabaseAdmin(): SupabaseClient<Database> {
  if (!isSupabaseConfigured()) {
    throw new AppError(
      503,
      'DATABASE_NOT_CONFIGURED',
      'Supabase credentials are incomplete. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in server/.env.',
    );
  }

  if (!cachedClient) {
    cachedClient = createClient<Database>(env.supabaseUrl, env.supabaseServiceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  }

  return cachedClient;
}

export async function checkDatabaseHealth(): Promise<'connected' | 'not_configured' | 'unreachable'> {
  if (!isSupabaseConfigured()) {
    return 'not_configured';
  }

  try {
    const supabase = getSupabaseAdmin();
    const { error } = await supabase.from('students').select('id').limit(1);
    return error ? 'unreachable' : 'connected';
  } catch {
    return 'unreachable';
  }
}
