import { createApp } from './app.js';
import { env, isSupabaseConfigured } from './config/env.js';

const app = createApp();

app.listen(env.port, () => {
  const dbState = isSupabaseConfigured() ? 'Supabase configured' : 'Missing SUPABASE_SERVICE_ROLE_KEY in server/.env';
  console.log(`[student-dossier-api] Listening on http://localhost:${env.port} (${dbState})`);
});
