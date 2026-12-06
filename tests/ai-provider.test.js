import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { loadConfig } from '../src/config/config.js';
import { createLogger } from '../src/utils/logger.js';
import { DatabaseManager } from '../src/database/connection.js';
import { AiService } from '../src/services/ai/ai-service.js';

function createAiTestEnv(keyOverrides = {}) {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rye-ai-'));
  const config = loadConfig();
  config.ai.primaryProvider = 'openai';
  config.ai.fallbackProviders = ['gemini', 'groq'];
  config.ai.keys = {
    openai: 'sk-test-openai',
    gemini: 'gm-test-key',
    anthropic: '',
    groq: 'gq-test-key',
    openrouter: '',
    ...keyOverrides,
  };
  const logger = createLogger({ level: 'error', logDir: tempDir, context: 'AITEST' });
  const dbManager = new DatabaseManager({ dbPath: ':memory:', logger });
  const db = dbManager.init();
  return { tempDir, config, logger, dbManager, db };
}

test('AiService falls back to secondary provider when primary fails and logs usage', async () => {
  const { tempDir, config, logger, dbManager, db } = createAiTestEnv();
  const calledUrls = [];

  const mockFetch = async (url) => {
    calledUrls.push(url);
    if (url.includes('api.openai.com')) {
      return {
        ok: false,
        status: 429,
        json: async () => ({ error: { message: 'rate limited' } }),
      };
    }
    if (url.includes('generativelanguage.googleapis.com')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          candidates: [{ content: { parts: [{ text: 'Halo dari Gemini!' }] } }],
          usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 5 },
        }),
      };
    }
    throw new Error(`Unexpected URL: ${url}`);
  };

  try {
    const aiService = new AiService({ config, db, logger, fetchImpl: mockFetch });
    const res = await aiService.chat({
      messages: [{ role: 'user', content: 'Hai' }],
    });

    assert.equal(res.provider, 'gemini');
    assert.equal(res.text, 'Halo dari Gemini!');
    assert.equal(calledUrls.length, 2);

    const logs = db
      .prepare('SELECT provider_name, status FROM ai_usage_logs ORDER BY id ASC')
      .all()
      .map((r) => ({ ...r }));
    assert.deepEqual(logs, [
      { provider_name: 'openai', status: 'failed' },
      { provider_name: 'gemini', status: 'success' },
    ]);

    const publicStatus = aiService.getPublicProviderStatus();
    const serialized = JSON.stringify(publicStatus);
    assert.doesNotMatch(serialized, /sk-test-openai/);
    assert.doesNotMatch(serialized, /gm-test-key/);
  } finally {
    dbManager.stop();
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test('AiService respects dailyLimit and setPrimaryProvider', async () => {
  const { tempDir, config, logger, dbManager, db } = createAiTestEnv();

  const mockFetch = async (url) => {
    if (url.includes('api.groq.com')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          choices: [{ message: { content: 'Balasan Groq' } }],
          usage: { prompt_tokens: 4, completion_tokens: 3 },
        }),
      };
    }
    return {
      ok: true,
      status: 200,
      json: async () => ({
        choices: [{ message: { content: 'Balasan OpenAI' } }],
      }),
    };
  };

  try {
    const aiService = new AiService({ config, db, logger, fetchImpl: mockFetch });
    aiService.setPrimaryProvider('groq', 'llama-3.3-70b-versatile');
    aiService.repo.upsertProvider({
      name: 'groq',
      model: 'llama-3.3-70b-versatile',
      isPrimary: true,
      priority: 1,
      enabled: true,
      dailyLimit: 1,
    });

    const first = await aiService.chat({ messages: [{ role: 'user', content: '1' }] });
    assert.equal(first.provider, 'groq');

    // Second call should skip groq (dailyLimit: 1 reached) and use openai
    const second = await aiService.chat({ messages: [{ role: 'user', content: '2' }] });
    assert.equal(second.provider, 'openai');
  } finally {
    dbManager.stop();
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test('AiService supports local Ollama provider without an API key', async () => {
  const { tempDir, config, logger, dbManager, db } = createAiTestEnv({
    openai: '',
    gemini: '',
    groq: '',
  });
  config.ai.primaryProvider = 'ollama';
  config.ai.fallbackProviders = [];
  config.ai.ollama = { enabled: true, baseUrl: 'http://127.0.0.1:11434', model: 'llama3.2' };

  let capturedUrl = '';
  const mockFetch = async (url) => {
    capturedUrl = url;
    return {
      ok: true,
      status: 200,
      json: async () => ({
        model: 'llama3.2',
        message: { role: 'assistant', content: 'Halo dari Ollama lokal!' },
        prompt_eval_count: 10,
        eval_count: 8,
      }),
    };
  };

  try {
    const aiService = new AiService({ config, db, logger, fetchImpl: mockFetch });
    const res = await aiService.chat({ messages: [{ role: 'user', content: 'Halo' }] });
    assert.equal(capturedUrl, 'http://127.0.0.1:11434/api/chat');
    assert.equal(res.provider, 'ollama');
    assert.equal(res.text, 'Halo dari Ollama lokal!');
  } finally {
    dbManager.stop();
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});
