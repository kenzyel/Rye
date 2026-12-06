/**
 * Extract plain text from common Baileys message structures.
 * @param {object} msg
 * @returns {string}
 */
export function extractMessageText(msg) {
  const m = msg?.message;
  if (!m) return '';

  const nativeParams = m.interactiveResponseMessage?.nativeFlowResponseMessage?.paramsJson;
  if (nativeParams) {
    try {
      const parsed = JSON.parse(nativeParams);
      if (parsed?.id) return String(parsed.id).trim();
    } catch {
      // ignore malformed paramsJson
    }
  }

  return (
    m.conversation ||
    m.extendedTextMessage?.text ||
    m.imageMessage?.caption ||
    m.videoMessage?.caption ||
    m.documentMessage?.caption ||
    m.buttonsResponseMessage?.selectedButtonId ||
    m.listResponseMessage?.singleSelectReply?.selectedRowId ||
    m.templateButtonReplyMessage?.selectedId ||
    ''
  ).trim();
}

/**
 * Normalize a Baileys WAMessage into a consistent internal message object.
 * @param {object} rawMsg
 * @returns {object|null}
 */
export function normalizeMessage(rawMsg) {
  const chatId = rawMsg?.key?.remoteJid;
  if (!chatId || chatId === 'status@broadcast') return null;

  const isGroup = chatId.endsWith('@g.us');
  const senderJid = isGroup
    ? rawMsg.key.participant || rawMsg.participant || chatId
    : chatId;
  const senderAltJid = isGroup
    ? rawMsg.key.participantAlt || ''
    : rawMsg.key.remoteJidAlt || '';

  return {
    messageId: rawMsg.key.id || '',
    chatId,
    senderJid,
    senderAltJid,
    isGroup,
    fromMe: Boolean(rawMsg.key.fromMe),
    pushName: rawMsg.pushName || '',
    text: extractMessageText(rawMsg),
    timestamp: Number(rawMsg.messageTimestamp || Date.now() / 1000),
    raw: rawMsg,
  };
}

/**
 * Coordinates incoming normalized WhatsApp messages.
 */
export class MessageHandler {
  /**
   * @param {object} deps
   * @param {object} deps.logger
   */
  constructor({ logger }) {
    this.logger = logger.child('Message');
    this.listeners = [];
  }

  /**
   * Register a downstream listener for normalized messages.
   * @param {(msg: object) => Promise<void>|void} listener
   */
  use(listener) {
    this.listeners.push(listener);
  }

  /**
   * Process a normalized message through registered listeners.
   * @param {object} msg
   */
  async handle(msg) {
    if (!msg || msg.isBotReply) return;
    this.logger.debug('Pesan masuk', {
      chatId: msg.chatId,
      senderJid: msg.senderJid,
      isGroup: msg.isGroup,
      fromMe: msg.fromMe,
      hasText: Boolean(msg.text),
    });

    for (const listener of this.listeners) {
      await listener(msg);
    }
  }
}
