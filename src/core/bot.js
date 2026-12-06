import { ALLOWED_MODES } from '../config/config.js';
import { AppError } from './error-handler.js';

/**
 * Core modular orchestrator for RYE WhatsApp Bot.
 */
export class RyeBot {
  /**
   * @param {object} deps
   * @param {object} deps.config
   * @param {object} deps.logger
   */
  constructor({ config, logger }) {
    this.config = config;
    this.logger = logger.child('Bot');
    this.mode = config.bot.mode;
    this.modules = new Map();
    this.status = 'created';
    this.startedAt = null;
  }

  /**
   * Register a modular component (database, connection, services, plugins).
   * @param {string} name
   * @param {object} mod
   */
  registerModule(name, mod) {
    if (!name || typeof name !== 'string') {
      throw new AppError('Nama modul tidak valid', { code: 'INVALID_MODULE' });
    }
    if (this.modules.has(name)) {
      throw new AppError(`Modul '${name}' sudah terdaftar`, { code: 'DUPLICATE_MODULE' });
    }
    this.modules.set(name, mod);
    this.logger.debug(`Modul terdaftar: ${name}`);
  }

  /**
   * Retrieve a registered module by name.
   * @param {string} name
   * @returns {object|undefined}
   */
  getModule(name) {
    return this.modules.get(name);
  }

  /**
   * Change the active operational mode.
   * @param {string} nextMode
   */
  setMode(nextMode) {
    const normalized = String(nextMode || '').trim().toLowerCase();
    if (!ALLOWED_MODES.includes(normalized)) {
      throw new AppError(`Mode tidak dikenal: ${nextMode}`, {
        code: 'INVALID_MODE',
        userMessage: `Mode tidak valid. Pilihan: ${ALLOWED_MODES.join(', ')}`,
      });
    }
    this.mode = normalized;
    this.logger.info(`Mode bot diubah ke '${normalized}'`);
  }

  /**
   * Initialize all registered modules in registration order.
   */
  async init() {
    this.logger.info(`Menginisialisasi ${this.config.bot.name}...`);
    for (const [name, mod] of this.modules.entries()) {
      if (typeof mod?.init === 'function') {
        await mod.init(this);
        this.logger.debug(`Modul diinisialisasi: ${name}`);
      }
    }
    this.status = 'initialized';
  }

  /**
   * Start the bot and all registered modules.
   */
  async start() {
    if (this.status === 'created') {
      await this.init();
    }
    for (const [name, mod] of this.modules.entries()) {
      if (typeof mod?.start === 'function') {
        await mod.start(this);
        this.logger.debug(`Modul dijalankan: ${name}`);
      }
    }
    this.startedAt = new Date();
    this.status = 'running';
    this.logger.info(`${this.config.bot.name} siap berjalan (mode: ${this.mode})`);
  }

  /**
   * Gracefully stop all registered modules in reverse order.
   */
  async stop() {
    const entries = [...this.modules.entries()].reverse();
    for (const [name, mod] of entries) {
      if (typeof mod?.stop === 'function') {
        await mod.stop(this);
        this.logger.debug(`Modul dihentikan: ${name}`);
      }
    }
    this.status = 'stopped';
    this.logger.info(`${this.config.bot.name} dihentikan.`);
  }

  /**
   * Return current bot runtime status.
   * @returns {object}
   */
  getStatus() {
    return {
      name: this.config.bot.name,
      mode: this.mode,
      status: this.status,
      startedAt: this.startedAt,
      modules: [...this.modules.keys()],
    };
  }
}
