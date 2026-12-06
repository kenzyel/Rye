import fs from 'node:fs';
import { EventEmitter } from 'node:events';
import makeWASocket, {
  DisconnectReason,
  downloadMediaMessage,
  fetchLatestBaileysVersion,
  generateWAMessageFromContent,
  prepareWAMessageMedia,
  proto,
  useMultiFileAuthState,
} from '@whiskeysockets/baileys';
import pino from 'pino';
import qrcode from 'qrcode-terminal';
import { AppError } from './error-handler.js';
import { normalizeMessage } from './message-handler.js';

/**
 * Manages the WhatsApp Web connection via Baileys with QR authentication
 * and automatic reconnection.
 */
export class WhatsAppConnection extends EventEmitter {
  /**
   * @param {object} deps
   * @param {object} deps.config
   * @param {object} deps.logger
   * @param {Function} [deps.socketFactory]
   * @param {Function} [deps.authStateFactory]
   * @param {Function} [deps.qrRenderer]
   * @param {Function} [deps.versionFetcher]
   */
  constructor({
    config,
    logger,
    socketFactory = makeWASocket,
    authStateFactory = useMultiFileAuthState,
    qrRenderer = (qr) => qrcode.generate(qr, { small: true }),
    versionFetcher = fetchLatestBaileysVersion,
  }) {
    super();
    this.config = config;
    this.logger = logger.child('WhatsApp');
    this.socketFactory = socketFactory;
    this.authStateFactory = authStateFactory;
    this.qrRenderer = qrRenderer;
    this.versionFetcher = versionFetcher;

    this.sock = null;
    this.reconnectAttempts = 0;
    this.reconnectTimer = null;
    this.stopping = false;
    this.connectionState = 'disconnected';
    this.sentMessageIds = new Set();
  }

  trackSentMessageId(id) {
    if (!id) return;
    this.sentMessageIds.add(id);
    const t = setTimeout(() => this.sentMessageIds.delete(id), 60_000);
    t.unref?.();
  }

  /**
   * Start the WhatsApp socket connection.
   */
  async start() {
    this.stopping = false;
    await this.connect();
  }

  /**
   * Establish a Baileys socket connection and bind lifecycle events.
   */
  async connect() {
    const sessionDir = this.config.whatsapp.sessionDir;
    fs.mkdirSync(sessionDir, { recursive: true });

    const { state, saveCreds } = await this.authStateFactory(sessionDir);
    let version;
    try {
      const versionInfo = await this.versionFetcher();
      version = versionInfo?.version;
    } catch {
      this.logger.warn('Gagal mengambil versi WA terbaru, menggunakan bawaan library.');
    }

    const socketOptions = {
      auth: state,
      logger: pino({ level: 'silent' }),
      browser: [this.config.bot.name, 'Desktop', '1.0.0'],
      markOnlineOnConnect: false,
    };
    if (version) {
      socketOptions.version = version;
    }

    this.sock = this.socketFactory(socketOptions);
    this.connectionState = 'connecting';

    this.sock.ev.on('creds.update', saveCreds);

    this.sock.ev.on('connection.update', (update) => {
      this.handleConnectionUpdate(update);
    });

    this.sock.ev.on('messages.upsert', ({ messages, type }) => {
      if (type !== 'notify' || !Array.isArray(messages)) return;
      for (const rawMsg of messages) {
        const normalized = normalizeMessage(rawMsg);
        if (normalized) {
          if (this.sentMessageIds.has(normalized.messageId)) {
            continue;
          }
          if (normalized.fromMe && this.sock?.user?.id) {
            normalized.senderJid = this.sock.user.id.replace(/:\d+@/, '@');
          }
          this.emit('message', normalized);
        }
      }
    });

    this.sock.ev.on('group-participants.update', (event) => {
      this.emit('group.participants', event);
    });
  }

  /**
   * Handle Baileys connection.update events (QR, open, close, reconnect).
   * @param {object} update
   */
  handleConnectionUpdate(update) {
    const { connection, lastDisconnect, qr } = update;

    if (qr) {
      this.connectionState = 'qr';
      this.logger.info('Scan QR Code berikut melalui WhatsApp > Perangkat Tertaut:');
      this.qrRenderer(qr);
      this.emit('qr', qr);
    }

    if (connection === 'open') {
      this.connectionState = 'open';
      this.reconnectAttempts = 0;
      this.logger.info('Terhubung ke WhatsApp!');
      this.emit('open');
      return;
    }

    if (connection === 'close') {
      this.connectionState = 'closed';
      const statusCode = lastDisconnect?.error?.output?.statusCode;
      const isLoggedOut = statusCode === DisconnectReason.loggedOut;

      if (this.stopping) {
        this.logger.info('Koneksi WhatsApp ditutup.');
        return;
      }

      if (isLoggedOut) {
        this.logger.warn(
          'Sesi WhatsApp keluar (logged out). Hapus folder sesi lalu jalankan ulang untuk scan QR baru.'
        );
        this.emit('logged_out');
        return;
      }

      this.scheduleReconnect(statusCode);
    }
  }

  /**
   * Schedule an exponential-backoff reconnect attempt.
   * @param {number|undefined} statusCode
   */
  scheduleReconnect(statusCode) {
    const maxAttempts = this.config.whatsapp.maxReconnectAttempts;
    if (this.reconnectAttempts >= maxAttempts) {
      this.logger.error(`Batas reconnect (${maxAttempts}) tercapai. Koneksi dihentikan.`);
      this.emit('reconnect_failed');
      return;
    }

    this.reconnectAttempts += 1;
    const delayMs = Math.min(30000, 1000 * 2 ** (this.reconnectAttempts - 1));
    this.logger.warn(
      `Koneksi terputus (code: ${statusCode ?? 'unknown'}). Mencoba ulang #${this.reconnectAttempts} dalam ${delayMs}ms...`
    );

    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect().catch((err) => {
        this.logger.error('Gagal melakukan reconnect', { message: err?.message });
      });
    }, delayMs);
  }

  /**
   * Send a WhatsApp message using the active socket.
   * @param {string} jid
   * @param {object} content
   * @param {object} [options]
   * @returns {Promise<object>}
   */
  async sendMessage(jid, content, options = {}) {
    if (!this.sock || this.connectionState !== 'open') {
      throw new AppError('WhatsApp belum terhubung.', {
        code: 'WA_NOT_CONNECTED',
        userMessage: 'Koneksi WhatsApp belum siap.',
      });
    }
    const res = await this.sock.sendMessage(jid, content, options);
    this.trackSentMessageId(res?.key?.id);
    return res;
  }

  /**
   * Simulate typing presence for a given duration if supported by socket.
   * @param {string} jid
   * @param {number} durationMs
   */
  async sendTyping(jid, durationMs) {
    if (!this.sock || typeof this.sock.sendPresenceUpdate !== 'function') return;
    await this.sock.sendPresenceUpdate('composing', jid);
    if (durationMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, durationMs));
    }
    await this.sock.sendPresenceUpdate('paused', jid);
  }

  async getGroupMetadata(jid) {
    if (!this.sock || typeof this.sock.groupMetadata !== 'function') return null;
    return this.sock.groupMetadata(jid);
  }

  async groupSettingUpdate(jid, setting) {
    if (!this.sock || typeof this.sock.groupSettingUpdate !== 'function') return;
    return this.sock.groupSettingUpdate(jid, setting);
  }

  async groupUpdateSubject(jid, subject) {
    if (!this.sock || typeof this.sock.groupUpdateSubject !== 'function') return;
    return this.sock.groupUpdateSubject(jid, subject);
  }

  async groupUpdateDescription(jid, description) {
    if (!this.sock || typeof this.sock.groupUpdateDescription !== 'function') return;
    return this.sock.groupUpdateDescription(jid, description);
  }

  async groupParticipantsUpdate(jid, participants, action) {
    if (!this.sock || typeof this.sock.groupParticipantsUpdate !== 'function') return;
    return this.sock.groupParticipantsUpdate(jid, participants, action);
  }

  async deleteMessage(jid, key) {
    if (!this.sock || typeof this.sock.sendMessage !== 'function') return;
    return this.sock.sendMessage(jid, { delete: key });
  }

  async groupInviteCode(jid) {
    if (!this.sock || typeof this.sock.groupInviteCode !== 'function') return null;
    return this.sock.groupInviteCode(jid);
  }

  async groupRevokeInvite(jid) {
    if (!this.sock || typeof this.sock.groupRevokeInvite !== 'function') return null;
    return this.sock.groupRevokeInvite(jid);
  }

  async profilePictureUrl(jid, type = 'image') {
    if (!this.sock || typeof this.sock.profilePictureUrl !== 'function') return null;
    return this.sock.profilePictureUrl(jid, type);
  }

  /**
   * Send an interactive nativeFlow menu with optional header banner image,
   * single_select category dropdown, and quick_reply buttons.
   */
  async sendInteractiveMenu(jid, { body, footer, imageBuffer, buttons, quoted }) {
    if (!this.sock || this.connectionState !== 'open') return false;

    let header = proto.Message.InteractiveMessage.Header.create({
      hasMediaAttachment: false,
    });

    if (imageBuffer) {
      const media = await prepareWAMessageMedia(
        { image: imageBuffer },
        { upload: this.sock.waUploadToServer }
      );
      header = proto.Message.InteractiveMessage.Header.create({
        hasMediaAttachment: true,
        imageMessage: media.imageMessage,
      });
    }

    const interactiveMessage = proto.Message.InteractiveMessage.create({
      header,
      body: proto.Message.InteractiveMessage.Body.create({ text: body }),
      footer: proto.Message.InteractiveMessage.Footer.create({ text: footer || '' }),
      nativeFlowMessage: proto.Message.InteractiveMessage.NativeFlowMessage.create({
        buttons,
      }),
    });

    const waMsg = generateWAMessageFromContent(
      jid,
      { viewOnceMessage: { message: { interactiveMessage } } },
      { userJid: this.sock.user?.id, quoted }
    );

    this.trackSentMessageId(waMsg.key.id);
    await this.sock.relayMessage(jid, waMsg.message, {
      messageId: waMsg.key.id,
      additionalNodes: [
        {
          tag: 'biz',
          attrs: {},
          content: [
            {
              tag: 'interactive',
              attrs: { type: 'native_flow', v: '1' },
              content: [{ tag: 'native_flow', attrs: { name: 'mixed' } }],
            },
          ],
        },
      ],
    });
    return true;
  }

  /**
   * Download media buffer from a Baileys WAMessage.
   * @param {object} rawMsg
   * @returns {Promise<Buffer>}
   */
  async downloadMedia(rawMsg) {
    return downloadMediaMessage(
      rawMsg,
      'buffer',
      {},
      { logger: pino({ level: 'silent' }), reuploadRequest: this.sock?.updateMediaMessage }
    );
  }

  /**
   * Stop the WhatsApp connection and clear any pending reconnect timers.
   */
  async stop() {
    this.stopping = true;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.sock && typeof this.sock.end === 'function') {
      this.sock.end(new Error('Bot stopped'));
    }
    this.connectionState = 'disconnected';
  }
}
