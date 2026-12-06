import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { bootstrap } from '../src/index.js';
import { loadConfig } from '../src/config/config.js';
import { createLogger } from '../src/utils/logger.js';
import { WhatsAppConnection } from '../src/core/connection.js';

test('Full bootstrap loads all plugins without conflicts and processes end-to-end commands', async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rye-e2e-'));
  const replies = [];
  let bot;

  // Use isolated temp DB and log dirs via env overrides
  const prevDb = process.env.DB_PATH;
  const prevLog = process.env.LOG_DIR;
  const prevTyping = process.env.TYPING_ENABLED;
  process.env.DB_PATH = path.join(tempDir, 'rye-e2e.sqlite');
  process.env.LOG_DIR = path.join(tempDir, 'logs');
  process.env.TYPING_ENABLED = 'false';

  try {
    bot = await bootstrap({
      connectWhatsApp: false,
      replyFn: async (_msg, text) => replies.push(text),
    });

    assert.equal(bot.getStatus().status, 'running');
    const commandHandler = bot.getModule('commandHandler');
    const messageHandler = bot.getModule('messageHandler');
    const commands = commandHandler.listCommands();
    assert.ok(commands.length >= 35, `Minimal 35 perintah termuat, aktual: ${commands.length}`);

    const userJid = '628777000111@s.whatsapp.net';
    const send = (text) =>
      messageHandler.handle({
        messageId: `id-${replies.length}`,
        chatId: userJid,
        senderJid: userJid,
        isGroup: false,
        fromMe: false,
        pushName: 'Tester',
        text,
        timestamp: Math.floor(Date.now() / 1000),
        raw: { key: { id: 'k1', remoteJid: userJid } },
      });

    await send('.ping');
    assert.match(replies.at(-1), /Pong!/);

    await send('.calc (5 + 5) * 4');
    assert.match(replies.at(-1), /40/);

    await send('.remember hobi: ngoding Node.js');
    assert.match(replies.at(-1), /Memori pribadi #1/);

    await send('.memory');
    assert.match(replies.at(-1), /ngoding Node\.js/);

    await send('.tod');
    assert.match(replies.at(-1), /\*(TRUTH|DARE)\*/);

    await send('.rpg');
    assert.match(replies.at(-1), /Profil RPG/);

    // Memory footprint check (< 512 MB RSS)
    const rssMb = process.memoryUsage().rss / (1024 * 1024);
    assert.ok(rssMb < 512, `RSS terlalu tinggi: ${rssMb.toFixed(1)} MB`);
  } finally {
    if (bot) await bot.stop();
    if (prevDb !== undefined) process.env.DB_PATH = prevDb;
    else delete process.env.DB_PATH;
    if (prevLog !== undefined) process.env.LOG_DIR = prevLog;
    else delete process.env.LOG_DIR;
    if (prevTyping !== undefined) process.env.TYPING_ENABLED = prevTyping;
    else delete process.env.TYPING_ENABLED;
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test('WhatsAppConnection schedules reconnect on transient close and resets on open', async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rye-reconn-'));
  const config = loadConfig();
  config.whatsapp.sessionDir = path.join(tempDir, 'session');
  config.whatsapp.maxReconnectAttempts = 3;
  const logger = createLogger({ level: 'error', logDir: tempDir, context: 'RECONN' });

  const mockSock = { ev: new EventEmitter(), end() {} };
  const conn = new WhatsAppConnection({
    config,
    logger,
    socketFactory: () => mockSock,
    authStateFactory: async () => ({ state: {}, saveCreds: async () => {} }),
    versionFetcher: async () => ({ version: [2, 3000, 1] }),
  });

  try {
    await conn.start();
    mockSock.ev.emit('connection.update', {
      connection: 'close',
      lastDisconnect: { error: { output: { statusCode: 408 } } },
    });
    assert.equal(conn.reconnectAttempts, 1);
    assert.ok(conn.reconnectTimer !== null);

    // Clear timer and simulate successful open resetting attempts
    clearTimeout(conn.reconnectTimer);
    conn.reconnectTimer = null;
    mockSock.ev.emit('connection.update', { connection: 'open' });
    assert.equal(conn.reconnectAttempts, 0);
  } finally {
    await conn.stop();
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});
