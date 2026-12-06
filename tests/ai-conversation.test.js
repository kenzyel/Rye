import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { loadConfig } from '../src/config/config.js';
import { createLogger } from '../src/utils/logger.js';
import { DatabaseManager } from '../src/database/connection.js';
import { SettingsRepository } from '../src/database/repositories/settings-repository.js';
import { AiService } from '../src/services/ai/ai-service.js';
import { ConversationService } from '../src/services/ai/conversation-service.js';

test('ConversationService persists character, sends history, and resets cleanly', async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rye-conv-'));
  const config = loadConfig();
  config.ai.primaryProvider = 'openai';
  config.ai.keys = { openai: 'sk-mock', gemini: '', anthropic: '', groq: '', openrouter: '' };

  const logger = createLogger({ level: 'error', logDir: tempDir, context: 'CONVTEST' });
  const dbManager = new DatabaseManager({ dbPath: ':memory:', logger });
  const db = dbManager.init();
  const settingsRepo = new SettingsRepository(db);

  const capturedBodies = [];
  const mockFetch = async (_url, opts) => {
    const body = JSON.parse(opts.body);
    capturedBodies.push(body);
    return {
      ok: true,
      status: 200,
      json: async () => ({
        choices: [{ message: { content: `Balasan ke-${capturedBodies.length}` } }],
      }),
    };
  };

  try {
    const aiService = new AiService({ config, db, logger, fetchImpl: mockFetch });
    const conv = new ConversationService({ db, aiService, settingsRepo });
    const msg = {
      messageId: 'm1',
      chatId: '628111@s.whatsapp.net',
      senderJid: '628111@s.whatsapp.net',
      isGroup: false,
    };

    conv.setCharacter(msg.chatId, 'santai');
    assert.equal(conv.getCharacterName(msg.chatId), 'santai');

    const r1 = await conv.ask({ msg, prompt: 'Halo RYE' });
    assert.equal(r1.character, 'santai');
    assert.equal(r1.text, 'Balasan ke-1');

    // Second turn should include prior user & assistant messages
    await conv.ask({ msg, prompt: 'Lanjut ya' });
    const secondMessages = capturedBodies[1].messages;
    assert.equal(secondMessages.length, 4); // system + user1 + assistant1 + user2
    assert.equal(secondMessages[1].content, 'Halo RYE');
    assert.equal(secondMessages[2].content, 'Balasan ke-1');

    // Coding override uses coding system prompt without overwriting saved chat character
    const codeRes = await conv.ask({ msg, prompt: 'fix bug', modeOverride: 'coding' });
    assert.equal(codeRes.character, 'coding');
    assert.equal(conv.getCharacterName(msg.chatId), 'santai');

    // Reset clears history
    conv.reset(msg.chatId);
    await conv.ask({ msg, prompt: 'Mulai baru' });
    assert.equal(capturedBodies[3].messages.length, 2); // system + user only
  } finally {
    dbManager.stop();
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});
