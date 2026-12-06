import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { loadConfig, getPublicConfig } from '../src/config/config.js';
import { createLogger } from '../src/utils/logger.js';
import { AppError } from '../src/core/error-handler.js';
import { sanitizeTextInput, validatePhoneNumber } from '../src/utils/validator.js';
import { DatabaseManager } from '../src/database/connection.js';
import { MessageRepository } from '../src/database/repositories/message-repository.js';

test('.gitignore excludes .env, SQLite files, and WhatsApp sessions', () => {
  const config = loadConfig();
  const gitignore = fs.readFileSync(path.join(config.rootDir, '.gitignore'), 'utf8');
  assert.match(gitignore, /^\.env$/m);
  assert.match(gitignore, /database\/\*\.sqlite/);
  assert.match(gitignore, /sessions\//);
});

test('validator sanitizes control characters, enforces length, and validates phone numbers', () => {
  assert.equal(sanitizeTextInput('halo\x00\x07 dunia'), 'halo dunia');
  assert.throws(() => sanitizeTextInput('a'.repeat(50), 20), AppError);
  assert.equal(validatePhoneNumber('+62 812-3456-7890'), '6281234567890');
  assert.throws(() => validatePhoneNumber('123'), AppError);
});

test('MessageRepository.pruneOldMessages enforces conversation retention policy', () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rye-sec-'));
  const logger = createLogger({ level: 'error', logDir: tempDir, context: 'SECTEST' });
  const dbManager = new DatabaseManager({ dbPath: ':memory:', logger });

  try {
    const db = dbManager.init();
    const msgRepo = new MessageRepository(db);

    // Insert an old message (45 days ago) and a recent message
    db.prepare(
      `INSERT INTO messages (chat_id, sender_jid, content, role, created_at)
       VALUES ('c1', 'u1', 'pesan lama', 'user', datetime('now', '-45 days'))`
    ).run();
    msgRepo.saveMessage({ chatId: 'c1', senderJid: 'u1', content: 'pesan baru', role: 'user' });

    const deleted = msgRepo.pruneOldMessages(30);
    assert.equal(deleted, 1);

    const remaining = msgRepo.getRecentHistory('c1', 10);
    assert.equal(remaining.length, 1);
    assert.equal(remaining[0].content, 'pesan baru');
  } finally {
    dbManager.stop();
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test('getPublicConfig never leaks secrets even when env keys are populated', () => {
  const config = loadConfig();
  config.ai.keys.openai = 'sk-super-secret-value';
  const pub = getPublicConfig(config);
  assert.doesNotMatch(JSON.stringify(pub), /sk-super-secret-value/);
});
