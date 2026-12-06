import fs from 'node:fs';
import path from 'node:path';

const LEVELS = Object.freeze({
  error: 0,
  warn: 1,
  info: 2,
  debug: 3,
});

const SENSITIVE_KEY_PATTERN = /key|token|secret|password|auth/i;

function sanitizeValue(value) {
  if (Array.isArray(value)) {
    return value.map(sanitizeValue);
  }
  if (value && typeof value === 'object') {
    const clean = {};
    for (const [k, v] of Object.entries(value)) {
      clean[k] = SENSITIVE_KEY_PATTERN.test(k) ? '[REDACTED]' : sanitizeValue(v);
    }
    return clean;
  }
  return value;
}

function getDateStamp() {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Create a structured logger that writes to console and daily log files
 * while redacting sensitive fields.
 * @param {object} [options]
 * @param {string} [options.level='info']
 * @param {string} [options.logDir]
 * @param {string} [options.context='RYE']
 * @returns {object}
 */
export function createLogger(options = {}) {
  const levelName = LEVELS[options.level] !== undefined ? options.level : 'info';
  const threshold = LEVELS[levelName];
  const logDir = options.logDir || null;
  const context = options.context || 'RYE';

  if (logDir) {
    fs.mkdirSync(logDir, { recursive: true });
  }

  function write(level, message, meta) {
    if (LEVELS[level] > threshold) return;

    const timestamp = new Date().toISOString();
    const safeMeta = meta !== undefined ? sanitizeValue(meta) : undefined;
    const metaText = safeMeta !== undefined ? ` ${JSON.stringify(safeMeta)}` : '';
    const line = `[${timestamp}] [${level.toUpperCase()}] [${context}] ${message}${metaText}`;

    if (level === 'error') {
      console.error(line);
    } else if (level === 'warn') {
      console.warn(line);
    } else {
      console.log(line);
    }

    if (logDir) {
      const filePath = path.join(logDir, `rye-${getDateStamp()}.log`);
      fs.appendFileSync(filePath, `${line}\n`, 'utf8');
    }
  }

  return {
    error: (msg, meta) => write('error', msg, meta),
    warn: (msg, meta) => write('warn', msg, meta),
    info: (msg, meta) => write('info', msg, meta),
    debug: (msg, meta) => write('debug', msg, meta),
    child: (childContext) =>
      createLogger({
        level: levelName,
        logDir,
        context: `${context}:${childContext}`,
      }),
  };
}
