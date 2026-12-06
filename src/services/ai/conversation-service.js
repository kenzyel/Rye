import { AppError } from '../../core/error-handler.js';
import { MessageRepository } from '../../database/repositories/message-repository.js';
import { CHARACTER_PROFILES, getCharacterProfile } from './characters.js';

/**
 * Coordinates AI chat, coding, curhat, and character personas with SQLite history.
 */
export class ConversationService {
  /**
   * @param {object} deps
   * @param {import('node:sqlite').DatabaseSync} deps.db
   * @param {import('./ai-service.js').AiService} deps.aiService
   * @param {import('../../database/repositories/settings-repository.js').SettingsRepository} deps.settingsRepo
   * @param {object} [deps.memoryService]
   */
  constructor({ db, aiService, settingsRepo, memoryService = null }) {
    this.messages = new MessageRepository(db);
    this.aiService = aiService;
    this.settingsRepo = settingsRepo;
    this.memoryService = memoryService;
  }

  /**
   * Get the active AI character name for a chat.
   * @param {string} chatId
   * @returns {string}
   */
  getCharacterName(chatId) {
    return this.settingsRepo.get(`chat_char:${chatId}`, 'default');
  }

  /**
   * Set the active AI character for a chat.
   * @param {string} chatId
   * @param {string} name
   * @returns {object}
   */
  setCharacter(chatId, name) {
    const key = String(name || '').toLowerCase();
    if (!CHARACTER_PROFILES[key]) {
      throw new AppError(`Karakter '${name}' tidak ditemukan.`, {
        code: 'UNKNOWN_CHARACTER',
        userMessage: `Karakter tidak dikenal. Pilihan: ${Object.keys(CHARACTER_PROFILES).join(', ')}`,
      });
    }
    this.settingsRepo.set(`chat_char:${chatId}`, key);
    return CHARACTER_PROFILES[key];
  }

  /**
   * Send a prompt to the AI with character persona, history, and optional memory context.
   * @param {object} params
   * @param {object} params.msg
   * @param {object} [params.user]
   * @param {string} params.prompt
   * @param {string} [params.modeOverride]
   * @param {string} [params.provider]
   * @returns {Promise<object>}
   */
  async ask({ msg, user, prompt, modeOverride, provider }) {
    if (!prompt || !prompt.trim()) {
      throw new AppError('Prompt kosong.', {
        code: 'EMPTY_PROMPT',
        userMessage: 'Tulis pertanyaan atau pesan setelah perintah.',
      });
    }

    const activeName = modeOverride || this.getCharacterName(msg.chatId);
    const profile = getCharacterProfile(activeName);

    let systemPrompt = profile.systemPrompt;
    if (this.memoryService && typeof this.memoryService.buildContextForChat === 'function') {
      const memCtx = this.memoryService.buildContextForChat({
        senderJid: msg.senderJid,
        chatId: msg.chatId,
        isGroup: msg.isGroup,
        query: prompt,
      });
      if (memCtx) {
        systemPrompt = `${systemPrompt}\n\nKonteks memori relevan:\n${memCtx}`;
      }
    }

    const history = this.messages.getRecentHistory(msg.chatId, 12);
    const fullMessages = [
      { role: 'system', content: systemPrompt },
      ...history,
      { role: 'user', content: prompt.trim() },
    ];

    const result = await this.aiService.chat({
      userId: user?.id ?? null,
      messages: fullMessages,
      provider,
    });

    this.messages.saveMessage({
      messageId: msg.messageId,
      chatId: msg.chatId,
      senderJid: msg.senderJid,
      isGroup: msg.isGroup,
      content: prompt.trim(),
      role: 'user',
    });
    this.messages.saveMessage({
      chatId: msg.chatId,
      senderJid: 'rye-assistant',
      isGroup: msg.isGroup,
      content: result.text,
      role: 'assistant',
    });

    return {
      ...result,
      character: profile.name,
    };
  }

  /**
   * Clear saved conversation history for a chat.
   * @param {string} chatId
   */
  reset(chatId) {
    this.messages.clearChatHistory(chatId);
  }
}
