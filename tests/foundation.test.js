import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { loadConfig, getPublicConfig } from '../src/config/config.js';
import { createLogger } from '../src/utils/logger.js';
import { AppError, toSafeUserMessage } from '../src/core/error-handler.js';
import { RyeBot } from '../src/core/bot.js';

test('loadConfig loads defaults and getPublicConfig omits API keys', () => {
  const config = loadConfig();
  assert.equal(config.bot.name, 'RYE');
  assert.equal(config.bot.prefix, '.');

  const pub = getPublicConfig(config);
  assert.equal('keys' in pub.ai, false);
});

test('createLogger writes log file and redacts sensitive fields', () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rye-log-'));
  try {
    const logger = createLogger({ level: 'debug', logDir: tempDir, context: 'TEST' });
    logger.info('uji rahasia', { apiKey: 'sk-12345', normal: 'ok' });

    const files = fs.readdirSync(tempDir);
    assert.equal(files.length, 1);

    const content = fs.readFileSync(path.join(tempDir, files[0]), 'utf8');
    assert.match(content, /\[REDACTED\]/);
    assert.doesNotMatch(content, /sk-12345/);
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test('toSafeUserMessage hides internal errors and shows AppError userMessage', () => {
  const opErr = new AppError('db fail detail', { userMessage: 'Gagal memproses data.' });
  assert.equal(toSafeUserMessage(opErr), 'Gagal memproses data.');

  const rawErr = new Error('SECRET_TOKEN=abc');
  assert.equal(toSafeUserMessage(rawErr), 'Terjadi kesalahan internal. Silakan coba lagi nanti.');
});

test('RyeBot manages module lifecycle and mode validation', async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rye-bot-'));
  try {
    const config = loadConfig();
    const logger = createLogger({ level: 'error', logDir: tempDir, context: 'TEST' });
    const bot = new RyeBot({ config, logger });

    const events = [];
    bot.registerModule('sample', {
      init: () => events.push('init'),
      start: () => events.push('start'),
      stop: () => events.push('stop'),
    });

    await bot.start();
    assert.equal(bot.getStatus().status, 'running');
    bot.setMode('self');
    assert.equal(bot.getStatus().mode, 'self');
    assert.throws(() => bot.setMode('invalid_mode'), AppError);

    await bot.stop();
    assert.deepEqual(events, ['init', 'start', 'stop']);
    assert.equal(bot.getStatus().status, 'stopped');
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});
