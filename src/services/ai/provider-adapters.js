import { AppError } from '../../core/error-handler.js';

async function postJson(url, headers, body, fetchImpl) {
  const response = await fetchImpl(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const errMsg = data?.error?.message || `HTTP ${response.status}`;
    throw new AppError(`AI provider error: ${errMsg}`, {
      code: 'AI_PROVIDER_HTTP_ERROR',
      userMessage: 'Layanan AI sedang bermasalah.',
    });
  }
  return data;
}

async function callOpenAICompatible(provider, req, fetchImpl) {
  const data = await postJson(
    provider.endpoint,
    { Authorization: `Bearer ${provider.apiKey}` },
    {
      model: provider.model,
      messages: req.messages,
      temperature: req.temperature ?? 0.7,
      max_tokens: req.maxTokens ?? 1024,
    },
    fetchImpl
  );

  const text = data?.choices?.[0]?.message?.content?.trim();
  if (!text) {
    throw new AppError('Respons AI kosong (OpenAI-compatible).', { code: 'AI_EMPTY_RESPONSE' });
  }

  return {
    text,
    provider: provider.name,
    model: data.model || provider.model,
    usage: {
      promptTokens: data.usage?.prompt_tokens || 0,
      completionTokens: data.usage?.completion_tokens || 0,
    },
  };
}

async function callGemini(provider, req, fetchImpl) {
  const systemMsg = req.messages.find((m) => m.role === 'system')?.content;
  const contents = req.messages
    .filter((m) => m.role !== 'system')
    .map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

  const body = {
    contents,
    generationConfig: {
      temperature: req.temperature ?? 0.7,
      maxOutputTokens: req.maxTokens ?? 1024,
    },
  };
  if (systemMsg) {
    body.systemInstruction = { parts: [{ text: systemMsg }] };
  }

  const url = `${provider.endpoint}/${encodeURIComponent(provider.model)}:generateContent?key=${encodeURIComponent(provider.apiKey)}`;
  const data = await postJson(url, {}, body, fetchImpl);

  const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join('').trim();
  if (!text) {
    throw new AppError('Respons AI kosong (Gemini).', { code: 'AI_EMPTY_RESPONSE' });
  }

  return {
    text,
    provider: provider.name,
    model: provider.model,
    usage: {
      promptTokens: data.usageMetadata?.promptTokenCount || 0,
      completionTokens: data.usageMetadata?.candidatesTokenCount || 0,
    },
  };
}

async function callAnthropic(provider, req, fetchImpl) {
  const systemMsg = req.messages.find((m) => m.role === 'system')?.content;
  const messages = req.messages
    .filter((m) => m.role !== 'system')
    .map((m) => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: m.content }));

  const body = {
    model: provider.model,
    max_tokens: req.maxTokens ?? 1024,
    temperature: req.temperature ?? 0.7,
    messages,
  };
  if (systemMsg) {
    body.system = systemMsg;
  }

  const data = await postJson(
    provider.endpoint,
    {
      'x-api-key': provider.apiKey,
      'anthropic-version': '2023-06-01',
    },
    body,
    fetchImpl
  );

  const text = data?.content?.map((c) => c.text).join('').trim();
  if (!text) {
    throw new AppError('Respons AI kosong (Anthropic).', { code: 'AI_EMPTY_RESPONSE' });
  }

  return {
    text,
    provider: provider.name,
    model: data.model || provider.model,
    usage: {
      promptTokens: data.usage?.input_tokens || 0,
      completionTokens: data.usage?.output_tokens || 0,
    },
  };
}

async function callOllama(provider, req, fetchImpl) {
  const data = await postJson(
    provider.endpoint,
    {},
    {
      model: provider.model,
      messages: req.messages,
      stream: false,
      options: {
        temperature: req.temperature ?? 0.7,
        num_predict: req.maxTokens ?? 1024,
      },
    },
    fetchImpl
  );

  const text = data?.message?.content?.trim();
  if (!text) {
    throw new AppError('Respons AI kosong (Ollama).', { code: 'AI_EMPTY_RESPONSE' });
  }

  return {
    text,
    provider: provider.name,
    model: data.model || provider.model,
    usage: {
      promptTokens: data.prompt_eval_count || 0,
      completionTokens: data.eval_count || 0,
    },
  };
}

const ADAPTERS = {
  openai: callOpenAICompatible,
  gemini: callGemini,
  anthropic: callAnthropic,
  ollama: callOllama,
};

/**
 * Invoke a configured AI provider uniformly by its format.
 * @param {object} provider
 * @param {object} req
 * @param {Function} [fetchImpl=fetch]
 * @returns {Promise<object>}
 */
export async function invokeProvider(provider, req, fetchImpl = fetch) {
  const adapter = ADAPTERS[provider.format];
  if (!adapter) {
    throw new AppError(`Format provider tidak didukung: ${provider.format}`, {
      code: 'UNSUPPORTED_AI_FORMAT',
    });
  }
  return adapter(provider, req, fetchImpl);
}
