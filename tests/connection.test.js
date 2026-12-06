import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DisconnectReason } from '@whiskeysockets/baileys';

import { loadConfig } from '../src/config/config.js';
import { createLogger } from '../src/utils/logger.js';
import { WhatsAppConnection } from '../src/core/connection.js';
import { normalizeMessage } from '../src/core/message-handler.js';

function createMockEnv() {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rye-wa-'));
  const config = loadConfig();
  config.whatsapp.sessionDir = path.join(tempDir, 'session');
  const logger = createLogger({ level: 'error', logDir: tempDir, context: 'WATEST' });
  return { tempDir, config, logger };
}

test('normalizeMessage extracts text and sender metadata for private and group chats', () => {
  const priv = normalizeMessage({
    key: { id: 'm1', remoteJid: '628111@s.whatsapp.net', fromMe: false },
    pushName: 'Andi',
    message: { conversation: '  halo rye  ' },
  });
  assert.equal(priv.isGroup, false);
  assert.equal(priv.senderJid, '628111@s.whatsapp.net');
  assert.equal(priv.text, 'halo rye');

  const grp = normalizeMessage({
    key: {
      id: 'm2',
      remoteJid: '120363000@g.us',
      participant: '628222@s.whatsapp.net',
      fromMe: false,
    },
    message: { extendedTextMessage: { text: '.ping' } },
  });
  assert.equal(grp.isGroup, true);
  assert.equal(grp.senderJid, '628222@s.whatsapp.net');
  assert.equal(grp.text, '.ping');
});

test('WhatsAppConnection renders QR, handles open/close, and sends messages', async () => {
  const { tempDir, config, logger } = createMockEnv();
  const mockSock = {
    ev: new EventEmitter(),
    sent: [],
    async sendMessage(jid, content) {
      this.sent.push({ jid, content });
      return { key: { id: 'sent-1' } };
    },
    end() {},
  };

  let renderedQr = null;
  const conn = new WhatsAppConnection({
    config,
    logger,
    socketFactory: () => mockSock,
    authStateFactory: async () => ({ state: {}, saveCreds: async () => {} }),
    qrRenderer: (qr) => {
      renderedQr = qr;
    },
    versionFetcher: async () => ({ version: [2, 3000, 1] }),
  });

  try {
    await conn.start();

    mockSock.ev.emit('connection.update', { qr: 'mock-qr-data' });
    assert.equal(renderedQr, 'mock-qr-data');
    assert.equal(conn.connectionState, 'qr');

    mockSock.ev.emit('connection.update', { connection: 'open' });
    assert.equal(conn.connectionState, 'open');

    await conn.sendMessage('628111@s.whatsapp.net', { text: 'Hai!' });
    assert.equal(mockSock.sent.length, 1);

    let loggedOutFired = false;
    conn.on('logged_out', () => {
      loggedOutFired = true;
    });
    mockSock.ev.emit('connection.update', {
      connection: 'close',
      lastDisconnect: { error: { output: { statusCode: DisconnectReason.loggedOut } } },
    });
    assert.equal(loggedOutFired, true);
  } finally {
    await conn.stop();
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});
