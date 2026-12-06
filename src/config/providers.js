export const PROVIDER_CATALOG = Object.freeze({
  openai: {
    name: 'openai',
    format: 'openai',
    endpoint: 'https://api.openai.com/v1/chat/completions',
    defaultModel: 'gpt-4o-mini',
  },
  gemini: {
    name: 'gemini',
    format: 'gemini',
    endpoint: 'https://generativelanguage.googleapis.com/v1beta/models',
    defaultModel: 'gemini-3.5-flash-lite',
  },
  anthropic: {
    name: 'anthropic',
    format: 'anthropic',
    endpoint: 'https://api.anthropic.com/v1/messages',
    defaultModel: 'claude-3-5-haiku-latest',
  },
  groq: {
    name: 'groq',
    format: 'openai',
    endpoint: 'https://api.groq.com/openai/v1/chat/completions',
    defaultModel: 'llama-3.3-70b-versatile',
  },
  openrouter: {
    name: 'openrouter',
    format: 'openai',
    endpoint: 'https://openrouter.ai/api/v1/chat/completions',
    defaultModel: 'openai/gpt-4o-mini',
  },
  ollama: {
    name: 'ollama',
    format: 'ollama',
    endpoint: 'http://127.0.0.1:11434/api/chat',
    defaultModel: 'llama3.2',
    requiresKey: false,
  },
});

/**
 * Merge static provider catalog, .env keys, and SQLite provider settings
 * into an ordered list of provider configurations.
 * @param {object} config
 * @param {object[]} [dbProviders=[]]
 * @returns {object[]}
 */
export function buildProviderConfigs(config, dbProviders = []) {
  const dbMap = new Map(dbProviders.map((row) => [row.name, row]));
  const primaryFromConfig = config.ai?.primaryProvider || '';
  const fallbacks = config.ai?.fallbackProviders || [];

  const merged = Object.values(PROVIDER_CATALOG).map((entry, idx) => {
    const dbRow = dbMap.get(entry.name);
    const apiKey = config.ai?.keys?.[entry.name] || '';
    const fallbackIdx = fallbacks.indexOf(entry.name);
    const isOllama = entry.name === 'ollama';
    const ollamaCfg = config.ai?.ollama || {};

    const endpoint = isOllama
      ? `${(ollamaCfg.baseUrl || 'http://127.0.0.1:11434').replace(/\/$/, '')}/api/chat`
      : entry.endpoint;
    const model = isOllama
      ? dbRow?.model || ollamaCfg.model || entry.defaultModel
      : dbRow?.model || entry.defaultModel;
    const hasKey = isOllama
      ? Boolean(
          ollamaCfg.enabled ||
            primaryFromConfig === 'ollama' ||
            fallbacks.includes('ollama') ||
            dbRow?.is_primary ||
            dbRow?.enabled
        )
      : Boolean(apiKey);

    return {
      name: entry.name,
      format: entry.format,
      endpoint,
      model,
      apiKey,
      hasKey,
      enabled: dbRow ? Boolean(dbRow.enabled) : true,
      isPrimary: dbRow ? Boolean(dbRow.is_primary) : entry.name === primaryFromConfig,
      dailyLimit: dbRow?.daily_limit ?? 0,
      priority: dbRow?.priority ?? (fallbackIdx >= 0 ? 10 + fallbackIdx : 100 + idx),
    };
  });

  return merged.sort((a, b) => {
    if (a.isPrimary !== b.isPrimary) return a.isPrimary ? -1 : 1;
    return a.priority - b.priority;
  });
}
