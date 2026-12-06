import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..', '..');

export const ALLOWED_MODES = Object.freeze([
  'public',
  'self',
  'group_only',
  'private_only',
  'silent',
  'ai_only',
  'maintenance',
]);

function parseBool(value, fallback) {
  if (value === undefined || value === '') return fallback;
  return String(value).trim().toLowerCase() === 'true';
}

function parseIntSafe(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) ? fallback : parsed;
}

function parseList(value) {
  if (!value) return [];
  return String(value)
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

/**
 * Load environment variables from a .env file if it exists, then build
 * and validate the application configuration object.
 * @param {object} [options]
 * @param {string} [options.rootDir]
 * @param {string} [options.envFile]
 * @returns {object}
 */
export function loadConfig(options = {}) {
  const rootDir = options.rootDir || PROJECT_ROOT;
  const envPath = options.envFile || path.join(rootDir, '.env');

  if (fs.existsSync(envPath) && typeof process.loadEnvFile === 'function') {
    process.loadEnvFile(envPath);
  }

  const rawMode = (process.env.BOT_MODE || 'public').trim().toLowerCase();
  const mode = ALLOWED_MODES.includes(rawMode) ? rawMode : 'public';

  const typingMinMs = Math.max(0, parseIntSafe(process.env.TYPING_MIN_MS, 5000));
  const typingMaxMs = Math.max(typingMinMs, parseIntSafe(process.env.TYPING_MAX_MS, 15000));

  return {
    rootDir,
    bot: {
      name: (process.env.BOT_NAME || 'RYE').trim(),
      prefix: (process.env.BOT_PREFIX || '.').trim(),
      mode,
      ownerNumbers: parseList(process.env.OWNER_NUMBERS),
    },
    database: {
      path: path.resolve(rootDir, process.env.DB_PATH || './database/rye.sqlite'),
    },
    whatsapp: {
      sessionDir: path.resolve(rootDir, process.env.WA_SESSION_DIR || './sessions/rye'),
      maxReconnectAttempts: Math.max(1, parseIntSafe(process.env.WA_MAX_RECONNECT_ATTEMPTS, 10)),
    },
    logging: {
      level: (process.env.LOG_LEVEL || 'info').trim().toLowerCase(),
      dir: path.resolve(rootDir, process.env.LOG_DIR || './logs'),
    },
    typing: {
      enabled: parseBool(process.env.TYPING_ENABLED, true),
      minMs: typingMinMs,
      maxMs: typingMaxMs,
    },
    ai: {
      primaryProvider: (process.env.AI_PRIMARY_PROVIDER || '').trim(),
      fallbackProviders: parseList(process.env.AI_FALLBACK_PROVIDERS),
      ollama: {
        enabled: parseBool(process.env.OLLAMA_ENABLED, false),
        baseUrl: (process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434').trim().replace(/\/$/, ''),
        model: (process.env.OLLAMA_MODEL || 'llama3.2').trim(),
      },
      keys: {
        openai: process.env.OPENAI_API_KEY || '',
        gemini: process.env.GEMINI_API_KEY || '',
        anthropic: process.env.ANTHROPIC_API_KEY || '',
        groq: process.env.GROQ_API_KEY || '',
        openrouter: process.env.OPENROUTER_API_KEY || '',
      },
    },
  };
}

/**
 * Return a safe subset of config without API keys or secrets.
 * @param {object} config
 * @returns {object}
 */
export function getPublicConfig(config) {
  return {
    bot: { ...config.bot },
    logging: { level: config.logging.level },
    typing: { ...config.typing },
    ai: {
      primaryProvider: config.ai.primaryProvider,
      fallbackProviders: [...config.ai.fallbackProviders],
    },
  };
}
