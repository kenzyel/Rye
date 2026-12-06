import { AppError } from '../../core/error-handler.js';
import { PROVIDER_CATALOG, buildProviderConfigs } from '../../config/providers.js';
import { AiRepository } from '../../database/repositories/ai-repository.js';
import { invokeProvider } from './provider-adapters.js';

/**
 * Multi-provider AI orchestrator with automatic fallback and usage logging.
 */
export class AiService {
  /**
   * @param {object} deps
   * @param {object} deps.config
   * @param {import('node:sqlite').DatabaseSync} deps.db
   * @param {object} deps.logger
   * @param {Function} [deps.fetchImpl=fetch]
   */
  constructor({ config, db, logger, fetchImpl = fetch }) {
    this.config = config;
    this.repo = new AiRepository(db);
    this.logger = logger.child('AI');
    this.fetchImpl = fetchImpl;
  }

  /**
   * Return ordered, eligible providers (enabled, has API key, under daily limit).
   * @param {string} [preferredProvider]
   * @returns {object[]}
   */
  getEligibleProviders(preferredProvider) {
    const merged = buildProviderConfigs(this.config, this.repo.listProviders());

    const eligible = merged.filter((p) => {
      if (!p.enabled || !p.hasKey) return false;
      if (p.dailyLimit > 0 && this.repo.getDailyUsageCount(p.name) >= p.dailyLimit) {
        this.logger.warn(`Provider '${p.name}' mencapai batas harian (${p.dailyLimit}).`);
        return false;
      }
      return true;
    });

    if (preferredProvider) {
      const idx = eligible.findIndex((p) => p.name === preferredProvider.toLowerCase());
      if (idx > 0) {
        const [picked] = eligible.splice(idx, 1);
        eligible.unshift(picked);
      }
    }

    return eligible;
  }

  /**
   * Execute an AI chat completion with automatic fallback across configured providers.
   * @param {object} params
   * @param {number|null} [params.userId=null]
   * @param {Array<{role: string, content: string}>} params.messages
   * @param {string} [params.provider]
   * @param {number} [params.temperature]
   * @param {number} [params.maxTokens]
   * @returns {Promise<object>}
   */
  async chat({ userId = null, messages, prompt, systemPromptOverride, provider, temperature, maxTokens }) {
    const resolvedMessages = Array.isArray(messages) && messages.length > 0
      ? messages
      : [
          ...(systemPromptOverride ? [{ role: 'system', content: systemPromptOverride }] : []),
          ...(prompt ? [{ role: 'user', content: prompt }] : []),
        ];
    const candidates = this.getEligibleProviders(provider);
    if (candidates.length === 0) {
      throw new AppError('Tidak ada provider AI yang siap digunakan.', {
        code: 'NO_AI_PROVIDER',
        userMessage: 'Belum ada provider AI yang dikonfigurasi atau batas harian tercapai.',
      });
    }

    let lastError = null;
    for (const candidate of candidates) {
      try {
        const result = await invokeProvider(
          candidate,
          { messages: resolvedMessages, temperature, maxTokens },
          this.fetchImpl
        );
        this.repo.logUsage({
          userId,
          providerName: candidate.name,
          model: result.model,
          promptTokens: result.usage.promptTokens,
          completionTokens: result.usage.completionTokens,
          status: 'success',
        });
        return result;
      } catch (err) {
        lastError = err;
        this.repo.logUsage({
          userId,
          providerName: candidate.name,
          model: candidate.model,
          status: 'failed',
        });
        this.logger.warn(`Provider '${candidate.name}' gagal, mencoba fallback...`, {
          message: err?.message,
        });
      }
    }

    throw new AppError(`Semua provider AI gagal: ${lastError?.message}`, {
      code: 'ALL_AI_FAILED',
      userMessage: 'Semua layanan AI sedang tidak tersedia. Silakan coba lagi nanti.',
    });
  }

  /**
   * Set the primary AI provider in SQLite.
   * @param {string} name
   * @param {string} [model]
   */
  setPrimaryProvider(name, model) {
    const key = String(name || '').toLowerCase();
    const catalog = PROVIDER_CATALOG[key];
    if (!catalog) {
      throw new AppError(`Provider '${name}' tidak dikenal.`, {
        code: 'UNKNOWN_PROVIDER',
        userMessage: `Provider tidak dikenal. Pilihan: ${Object.keys(PROVIDER_CATALOG).join(', ')}`,
      });
    }
    this.repo.upsertProvider({
      name: key,
      model: model || catalog.defaultModel,
      isPrimary: true,
      priority: 1,
      enabled: true,
    });
  }

  /**
   * Return public provider status without exposing API keys.
   * @returns {object[]}
   */
  getPublicProviderStatus() {
    const merged = buildProviderConfigs(this.config, this.repo.listProviders());
    return merged.map((p) => ({
      name: p.name,
      model: p.model,
      enabled: p.enabled,
      configured: p.hasKey,
      isPrimary: p.isPrimary,
      dailyLimit: p.dailyLimit,
      usedToday: this.repo.getDailyUsageCount(p.name),
    }));
  }
}
