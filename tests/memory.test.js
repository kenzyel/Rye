import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { loadConfig } from '../src/config/config.js';
import { createLogger } from '../src/utils/logger.js';
import { DatabaseManager } from '../src/database/connection.js';
import { SettingsRepository } from '../src/database/repositories/settings-repository.js';
import { PermissionService } from '../src/services/user/permission-service.js';
import { MemoryService, parseCategoryContent } from '../src/services/memory/memory-service.js';
import { AiService } from '../src/services/ai/ai-service.js';
import { ConversationService } from '../src/services/ai/conversation-service.js';

function setupMemoryEnv() {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rye-mem-'));
  const config = loadConfig();
  config.ai.primaryProvider = 'openai';
  config.ai.keys = { openai: 'sk-mock', gemini: '', anthropic: '', groq: '', openrouter: '' };
  const logger = createLogger({ level: 'error', logDir: tempDir, context: 'MEMTEST' });
  const dbManager = new DatabaseManager({ dbPath: ':memory:', logger });
  const db = dbManager.init();
  const settingsRepo = new SettingsRepository(db);
  const permissionService = new PermissionService({ db });
  const memoryService = new MemoryService({ db, settingsRepo });
  return { tempDir, config, logger, dbManager, db, settingsRepo, permissionService, memoryService };
}

test('parseCategoryContent extracts optional category prefix', () => {
  assert.deepEqual(parseCategoryContent('proyek: bangun bot RYE'), {
    category: 'proyek',
    content: 'bangun bot RYE',
  });
  assert.deepEqual(parseCategoryContent('suka kopi hitam'), {
    category: 'general',
    content: 'suka kopi hitam',
  });
});

test('MemoryService strictly isolates personal and group memories', () => {
  const { tempDir, dbManager, permissionService, memoryService } = setupMemoryEnv();
  try {
    const alice = '628111@s.whatsapp.net';
    const bob = '628222@s.whatsapp.net';
    const groupA = '120363001@g.us';
    const groupB = '120363002@g.us';

    permissionService.ensureUser({ jid: alice, name: 'Alice' });
    permissionService.ensureUser({ jid: bob, name: 'Bob' });

    const saved = memoryService.rememberPersonal({
      senderJid: alice,
      category: 'curhat',
      content: 'Alice rahasia pribadi tentang tugas kuliah',
      importance: 4,
    });
    memoryService.rememberGroup({
      groupJid: groupA,
      category: 'rules',
      content: 'Grup A dilarang spam link',
    });
    memoryService.rememberGroup({
      groupJid: groupB,
      category: 'event',
      content: 'Grup B rapat hari Minggu',
    });

    // Alice gets her personal memory in DM
    const aliceDmCtx = memoryService.buildContextForChat({
      senderJid: alice,
      chatId: alice,
      isGroup: false,
      query: 'tugas kuliah',
    });
    assert.match(aliceDmCtx, /Alice rahasia pribadi/);

    // Bob NEVER sees Alice's personal memory
    const bobDmCtx = memoryService.buildContextForChat({
      senderJid: bob,
      chatId: bob,
      isGroup: false,
      query: 'tugas kuliah',
    });
    assert.equal(bobDmCtx, '');

    // Group A NEVER sees Alice's personal memory nor Group B's memory
    const groupACtx = memoryService.buildContextForChat({
      senderJid: alice,
      chatId: groupA,
      isGroup: true,
      query: 'rahasia rapat spam',
    });
    assert.match(groupACtx, /Grup A dilarang spam link/);
    assert.doesNotMatch(groupACtx, /Alice rahasia pribadi/);
    assert.doesNotMatch(groupACtx, /Grup B rapat/);

    // Bob cannot delete Alice's memory
    assert.equal(memoryService.forgetPersonal(bob, String(saved.id)).deleted, 0);
    assert.equal(memoryService.forgetPersonal(alice, String(saved.id)).deleted, 1);
  } finally {
    dbManager.stop();
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test('ConversationService injects relevant memory into AI system prompt', async () => {
  const { tempDir, config, logger, dbManager, db, settingsRepo, permissionService, memoryService } =
    setupMemoryEnv();

  let capturedSystemPrompt = '';
  const mockFetch = async (_url, opts) => {
    const body = JSON.parse(opts.body);
    capturedSystemPrompt = body.messages[0].content;
    return {
      ok: true,
      status: 200,
      json: async () => ({ choices: [{ message: { content: 'Oke, saya ingat!' } }] }),
    };
  };

  try {
    const alice = '628111@s.whatsapp.net';
    permissionService.ensureUser({ jid: alice, name: 'Alice' });
    memoryService.rememberPersonal({
      senderJid: alice,
      category: 'proyek',
      content: 'Sedang mengembangkan RYE dengan SQLite',
    });

    const aiService = new AiService({ config, db, logger, fetchImpl: mockFetch });
    const conv = new ConversationService({ db, aiService, settingsRepo, memoryService });

    await conv.ask({
      msg: { messageId: 'm1', chatId: alice, senderJid: alice, isGroup: false },
      prompt: 'Apa proyek saya?',
    });
    assert.match(capturedSystemPrompt, /Sedang mengembangkan RYE dengan SQLite/);
  } finally {
    dbManager.stop();
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});
