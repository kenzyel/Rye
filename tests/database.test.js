import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { createLogger } from '../src/utils/logger.js';
import { DatabaseManager } from '../src/database/connection.js';
import { UserRepository } from '../src/database/repositories/user-repository.js';
import { SettingsRepository } from '../src/database/repositories/settings-repository.js';

function createTempLogger() {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rye-dbtest-'));
  const logger = createLogger({ level: 'error', logDir: tempDir, context: 'DBTEST' });
  return { logger, tempDir };
}

test('DatabaseManager initializes schema, migrations, and default roles/permissions', () => {
  const { logger, tempDir } = createTempLogger();
  const dbManager = new DatabaseManager({
    dbPath: ':memory:',
    logger,
    ownerNumbers: ['6281234567890'],
  });

  try {
    const db = dbManager.init();
    const tables = db
      .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'")
      .all()
      .map((r) => r.name);

    const expectedTables = [
      'schema_migrations',
      'roles',
      'permissions',
      'role_permissions',
      'users',
      'user_permissions',
      'groups',
      'group_settings',
      'messages',
      'personal_memories',
      'group_memories',
      'memory_embeddings',
      'ai_providers',
      'ai_usage_logs',
      'banned_users',
      'premium_users',
      'games',
      'game_players',
      'warnings',
      'bot_settings',
    ];

    for (const table of expectedTables) {
      assert.ok(tables.includes(table), `Tabel ${table} harus ada`);
    }

    const roles = db.prepare('SELECT name FROM roles').all().map((r) => r.name);
    assert.deepEqual(roles.sort(), ['admin', 'banned', 'guest', 'member', 'owner', 'premium']);

    const owner = db
      .prepare("SELECT u.phone, r.name AS role_name FROM users u JOIN roles r ON r.id = u.role_id WHERE u.phone = '6281234567890'")
      .get();
    assert.equal(owner.role_name, 'owner');
  } finally {
    dbManager.stop();
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test('UserRepository and SettingsRepository persist and update records', () => {
  const { logger, tempDir } = createTempLogger();
  const dbManager = new DatabaseManager({ dbPath: ':memory:', logger });

  try {
    const db = dbManager.init();
    const users = new UserRepository(db);
    const settings = new SettingsRepository(db);

    const created = users.upsertUser({
      jid: '628999000111@s.whatsapp.net',
      phone: '628999000111',
      name: 'Budi',
    });
    assert.equal(created.role_name, 'member');
    assert.equal(created.name, 'Budi');

    const promoted = users.setRole('628999000111@s.whatsapp.net', 'premium');
    assert.equal(promoted.role_name, 'premium');
    assert.equal(users.listByRole('premium').length, 1);

    settings.set('bot_mode', 'self');
    assert.equal(settings.get('bot_mode'), 'self');
    assert.equal(settings.get('missing_key', 'default'), 'default');
    assert.deepEqual(settings.getAll(), { bot_mode: 'self' });
  } finally {
    dbManager.stop();
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});
