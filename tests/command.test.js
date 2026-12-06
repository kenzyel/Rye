import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { loadConfig } from '../src/config/config.js';
import { createLogger } from '../src/utils/logger.js';
import { RyeBot } from '../src/core/bot.js';
import { AppError } from '../src/core/error-handler.js';
import { CommandHandler, parseCommand } from '../src/core/command-handler.js';
import { loadPluginsFromDir } from '../src/handlers/commands/plugin-loader.js';
import { DatabaseManager } from '../src/database/connection.js';
import { SettingsRepository } from '../src/database/repositories/settings-repository.js';
import { PermissionService } from '../src/services/user/permission-service.js';
import { createPermissionMiddleware } from '../src/middleware/permission.js';
import { CooldownManager } from '../src/middleware/cooldown.js';

test('parseCommand parses prefix, command, args, and rawArgs', () => {
  assert.equal(parseCommand('halo biasa', '.'), null);
  assert.equal(parseCommand('.', '.'), null);

  const parsed = parseCommand('.Menu  ai  detail ', '.');
  assert.deepEqual(parsed, {
    prefix: '.',
    command: 'menu',
    args: ['ai', 'detail'],
    rawArgs: 'ai  detail',
  });
});

test('CommandHandler routes plugins, enforces permissions, cooldowns, and safe errors', async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rye-cmd-'));
  const config = loadConfig();
  config.typing.enabled = false;
  const logger = createLogger({ level: 'error', logDir: tempDir, context: 'CMDTEST' });

  const dbManager = new DatabaseManager({
    dbPath: ':memory:',
    logger,
    ownerNumbers: ['628111000111'],
  });
  const db = dbManager.init();
  const bot = new RyeBot({ config, logger });
  const settingsRepo = new SettingsRepository(db);
  const permissionService = new PermissionService({
    db,
    ownerNumbers: ['628111000111'],
  });
  const permissionMiddleware = createPermissionMiddleware({
    permissionService,
    getMode: () => bot.mode,
  });

  const replies = [];
  const handler = new CommandHandler({
    config,
    logger,
    permissionMiddleware,
    cooldownManager: new CooldownManager(),
    replyFn: async (_msg, text) => replies.push(text),
    services: { bot, db, settingsRepo, permissionService },
  });

  try {
    const loaded = await loadPluginsFromDir(
      path.join(config.rootDir, 'src', 'plugins'),
      handler,
      logger
    );
    assert.ok(loaded >= 7);

    handler.register({
      name: 'boom',
      execute: () => {
        throw new AppError('internal detail', { userMessage: 'Error aman.' });
      },
    });

    const memberMsg = {
      chatId: '628222000222@s.whatsapp.net',
      senderJid: '628222000222@s.whatsapp.net',
      isGroup: false,
      pushName: 'User',
      text: '.ping',
      timestamp: Math.floor(Date.now() / 1000),
    };

    await handler.handle(memberMsg);
    assert.match(replies.at(-1), /Pong!/);

    // Cooldown triggers on immediate repeat for non-owner
    await handler.handle(memberMsg);
    assert.match(replies.at(-1), /Tunggu/);

    // Member cannot run .setmode
    await handler.handle({ ...memberMsg, text: '.setmode self' });
    assert.match(replies.at(-1), /tidak memiliki izin/);

    // Owner can run .setmode and .menu
    const ownerMsg = {
      ...memberMsg,
      chatId: '628111000111@s.whatsapp.net',
      senderJid: '628111000111@s.whatsapp.net',
      text: '.setmode self',
    };
    await handler.handle(ownerMsg);
    assert.equal(bot.mode, 'self');
    assert.equal(settingsRepo.get('bot_mode'), 'self');

    await handler.handle({ ...ownerMsg, text: '.menu' });
    assert.match(replies.at(-1), /Nama Bot : \*RYE\*/);

    await handler.handle({ ...ownerMsg, text: '.boom' });
    assert.equal(replies.at(-1), 'Error aman.');
  } finally {
    dbManager.stop();
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});
