import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { createLogger } from '../src/utils/logger.js';
import { AppError } from '../src/core/error-handler.js';
import { DatabaseManager } from '../src/database/connection.js';
import { GameEngine } from '../src/services/games/game-engine.js';
import { plugins as socialPlugins } from '../src/plugins/games/social-deduction.js';

test('GameEngine manages session lifecycle, prevents duplicate active games, and records winners', () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rye-game-'));
  const logger = createLogger({ level: 'error', logDir: tempDir, context: 'GAMETEST' });
  const dbManager = new DatabaseManager({ dbPath: ':memory:', logger });
  const db = dbManager.init();

  try {
    const engine = new GameEngine(db);
    const p1 = '628111@s.whatsapp.net';
    const p2 = '628222@s.whatsapp.net';
    const p3 = '628333@s.whatsapp.net';

    const session = engine.createSession({
      chatId: '120363001@g.us',
      gameType: 'impostor',
      createdBy: p1,
    });
    assert.equal(session.status, 'waiting');

    engine.joinSession(session.id, p2);
    engine.joinSession(session.id, p3);
    assert.equal(engine.getPlayers(session.id).length, 3);

    // Player in active game cannot start another session in another chat
    assert.throws(
      () =>
        engine.createSession({
          chatId: '120363002@g.us',
          gameType: 'mafia',
          createdBy: p2,
        }),
      AppError
    );

    engine.endSession(session.id, [p1, p3]);
    const players = engine.getPlayers(session.id);
    assert.equal(players.find((p) => p.user_jid === p1).score, 1);
    assert.equal(players.find((p) => p.user_jid === p2).score, 0);
    assert.equal(engine.getActiveSession('120363001@g.us'), undefined);
  } finally {
    dbManager.stop();
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test('Social deduction plugin assigns roles and starts game cleanly', async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rye-sd-'));
  const logger = createLogger({ level: 'error', logDir: tempDir, context: 'SDTEST' });
  const dbManager = new DatabaseManager({ dbPath: ':memory:', logger });
  const db = dbManager.init();
  const gameEngine = new GameEngine(db);

  try {
    const impostorCmd = socialPlugins.find((p) => p.name === 'impostor');
    const chatId = '120363999@g.us';
    const replies = [];
    const dmSent = [];
    const mockWa = {
      sendMessage: async (jid, content) => dmSent.push({ jid, text: content.text }),
    };

    const run = (senderJid, args) =>
      impostorCmd.execute({
        args,
        msg: { chatId, senderJid, isGroup: true },
        reply: async (t) => replies.push(t),
        gameEngine,
        whatsapp: mockWa,
      });

    await run('628111@s.whatsapp.net', ['create']);
    await run('628222@s.whatsapp.net', ['join']);
    await run('628333@s.whatsapp.net', ['join']);
    await run('628111@s.whatsapp.net', ['start']);

    assert.equal(dmSent.length, 3);
    assert.equal(dmSent.filter((d) => d.text.endsWith('*Impostor*')).length, 1);
    assert.equal(dmSent.filter((d) => d.text.endsWith('*Crewmate*')).length, 2);
  } finally {
    dbManager.stop();
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});
