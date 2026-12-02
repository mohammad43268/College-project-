import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const serverEnvPath = path.resolve(__dirname, '../../.env');
const rootEnvPath = path.resolve(__dirname, '../../../.env');

/**
 * Loads server/.env first, then fills any missing or blank values from root .env.
 * Existing non-empty process.env values always take precedence.
 */
function loadEnvironmentFiles(): void {
  for (const envPath of [serverEnvPath, rootEnvPath]) {
    if (!fs.existsSync(envPath)) continue;
    const parsed = dotenv.parse(fs.readFileSync(envPath));
    for (const [key, value] of Object.entries(parsed)) {
      const current = process.env[key];
      if (!current || current.trim().length === 0) {
        process.env[key] = value;
      }
    }
  }
}

loadEnvironmentFiles();

function parsePort(rawPort: string | undefined): number {
  const parsed = Number(rawPort ?? '5000');
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
    return 5000;
  }
  return parsed;
}

function parseOriginList(rawOrigin: string | undefined): string[] {
  const value = (rawOrigin ?? 'http://localhost:5173').trim();
  return value
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

function isValidHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

const supabaseUrl = (process.env.SUPABASE_URL ?? '').trim();
const supabaseServiceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY ?? '').trim();

export const env = {
  port: parsePort(process.env.PORT),
  clientOrigins: parseOriginList(process.env.CLIENT_ORIGIN),
  supabaseUrl,
  supabaseServiceRoleKey,
} as const;

export function isSupabaseConfigured(): boolean {
  return isValidHttpUrl(env.supabaseUrl) && env.supabaseServiceRoleKey.length > 0;
}
