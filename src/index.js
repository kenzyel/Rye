import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadConfig, getPublicConfig } from './config/config.js';
import { createLogger } from './utils/logger.js';
import { registerGlobalErrorHandlers } from './core/error-handler.js';
import { RyeBot } from './core/bot.js';
import { DatabaseManager } from './database/connection.js';
import { SettingsRepository } from './database/repositories/settings-repository.js';
import { ProfileRepository } from './database/repositories/profile-repository.js';
import { WhatsAppConnection } from './core/connection.js';
import { MessageHandler } from './core/message-handler.js';
import { CommandHandler } from './core/command-handler.js';
import { loadPluginsFromDir } from './handlers/commands/plugin-loader.js';
import { PermissionService } from './services/user/permission-service.js';
import { createPermissionMiddleware } from './middleware/permission.js';
import { CooldownManager } from './middleware/cooldown.js';
import { AiService } from './services/ai/ai-service.js';
import { ConversationService } from './services/ai/conversation-service.js';
import { MemoryService } from './services/memory/memory-service.js';
import { GroupService } from './services/group/group-service.js';
import { MediaService } from './services/media/media-service.js';
import { installAudioStickerInspector } from './services/media/audio-sticker.js';
import { DownloaderService } from './services/media/downloader-service.js';
import { GameEngine } from './services/games/game-engine.js';
import { createTempCleaner } from './utils/temp-cleaner.js';

/**
 * Bootstrap and start the RYE bot instance.
 * @param {object} [options]
 * @param {boolean} [options.connectWhatsApp=true]
 * @param {Function} [options.replyFn]
 * @returns {Promise<RyeBot>}
 */
export async function bootstrap(options = {}) {
  const { connectWhatsApp = true, replyFn, ...configOptions } = options;
  const config = loadConfig(configOptions);
  const logger = createLogger({
    level: config.logging.level,
    logDir: config.logging.dir,
    context: config.bot.name,
  });

  registerGlobalErrorHandlers(logger);

  const bot = new RyeBot({ config, logger });
  const database = new DatabaseManager({
    dbPath: config.database.path,
    logger,
    ownerNumbers: config.bot.ownerNumbers,
  });
  const db = database.init();
  bot.registerModule('database', database);

  const settingsRepo = new SettingsRepository(db);
  const profileRepo = new ProfileRepository(db);
  const savedMode = settingsRepo.get('bot_mode');
  if (savedMode) {
    try {
      bot.setMode(savedMode);
    } catch {
      logger.warn(`Mode tersimpan '${savedMode}' tidak valid, menggunakan default.`);
    }
  }
  const savedBotName = settingsRepo.get('bot_name');
  if (savedBotName) config.bot.name = savedBotName;
  const savedOwnerName = settingsRepo.get('owner_name');
  if (savedOwnerName) config.bot.ownerName = savedOwnerName;

  const permissionService = new PermissionService({
    db,
    ownerNumbers: config.bot.ownerNumbers,
  });
  const permissionMiddleware = createPermissionMiddleware({
    permissionService,
    getMode: () => bot.mode,
    isWhitelistEnabled: () => settingsRepo.get('whitelist_mode', 'off') === 'on',
  });
  const cooldownManager = new CooldownManager();
  const memoryService = new MemoryService({ db, settingsRepo });
  const groupService = new GroupService({ db, permissionService });
  const tempDir = path.join(config.rootDir, 'storage', 'temp');
  const mediaService = new MediaService({ tempDir, logger });
  const downloaderService = new DownloaderService({ logger });
  const gameEngine = new GameEngine(db);
  const tempCleaner = createTempCleaner({ tempDir, logger });
  bot.registerModule('tempCleaner', tempCleaner);
  const aiService = new AiService({ config, db, logger });
  const conversationService = new ConversationService({
    db,
    aiService,
    settingsRepo,
    memoryService,
  });

  let whatsapp = null;
  const effectiveReplyFn =
    replyFn ||
    (async (msg, text) => {
      if (whatsapp) {
        await whatsapp.sendMessage(msg.chatId, { text }, { quoted: msg.raw });
      }
    });

  const commandHandler = new CommandHandler({
    config,
    logger,
    permissionMiddleware,
    cooldownManager,
    replyFn: effectiveReplyFn,
    typingFn: (jid, ms) => whatsapp?.sendTyping(jid, ms),
    services: {
      bot,
      db,
      settingsRepo,
      profileRepo,
      permissionService,
      aiService,
      conversationService,
      memoryService,
      groupService,
      mediaService,
      downloaderService,
      gameEngine,
      get whatsapp() {
        return whatsapp;
      },
    },
  });

  const pluginsDir = path.join(config.rootDir, 'src', 'plugins');
  await loadPluginsFromDir(pluginsDir, commandHandler, logger);
  bot.registerModule('commandHandler', commandHandler);

  const messageHandler = new MessageHandler({ logger });
  messageHandler.use(async (msg) => {
    if (msg.isGroup) {
      const mod = groupService.evaluateModeration({ msg });
      if (mod.violated) {
        if (whatsapp) {
          await whatsapp.deleteMessage(msg.chatId, msg.raw.key).catch(() => {});
          await effectiveReplyFn(
            msg,
            `Peringatan (${mod.warningCount}/${mod.maxWarnings}) untuk pelanggaran *${mod.rule}*.`
          );
          if (mod.shouldKick) {
            await whatsapp
              .groupParticipantsUpdate(msg.chatId, [msg.senderJid], 'remove')
              .catch(() => {});
          }
        }
        return;
      }
    }
    await commandHandler.handle(msg);
  });
  bot.registerModule('messageHandler', messageHandler);

  if (connectWhatsApp) {
    installAudioStickerInspector(config.logging.dir);
    whatsapp = new WhatsAppConnection({ config, logger });
    whatsapp.on('message', (msg) => {
      messageHandler.handle(msg).catch((err) => {
        logger.error('Gagal memproses pesan masuk', { message: err?.message });
      });
    });
    whatsapp.on('group.participants', async (event) => {
      try {
        const meta = await whatsapp.getGroupMetadata(event.id).catch(() => null);
        const greeting = groupService.buildParticipantGreeting(event, meta?.subject || 'Grup');
        if (greeting) {
          await whatsapp.sendMessage(event.id, {
            text: greeting.text,
            mentions: greeting.mentions,
          });
        }
      } catch (err) {
        logger.error('Gagal mengirim welcome/goodbye', { message: err?.message });
      }
    });
    bot.registerModule('whatsapp', whatsapp);
  }

  logger.debug('Konfigurasi publik dimuat', getPublicConfig(config));

  await bot.start();
  return bot;
}

const isDirectRun =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
  const bot = await bootstrap();

  const shutdown = async (signal) => {
    bot.logger.info(`Menerima sinyal ${signal}, menghentikan bot...`);
    await bot.stop();
    process.exit(0);
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}
