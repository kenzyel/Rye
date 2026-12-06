import { toSafeUserMessage } from './error-handler.js';
import { requireGroup, requirePrivate } from '../middleware/group-only.js';

/**
 * Parse a message string into command name, arguments, and raw argument text.
 * @param {string} text
 * @param {string|string[]} prefixes
 * @returns {{ prefix: string, command: string, args: string[], rawArgs: string }|null}
 */
export function parseCommand(text, prefixes = '.') {
  if (!text || typeof text !== 'string') return null;
  const trimmed = text.trim();
  const prefixList = Array.isArray(prefixes) ? prefixes : [prefixes];
  const matchedPrefix = prefixList.find((p) => p && trimmed.startsWith(p));
  if (!matchedPrefix) return null;

  const body = trimmed.slice(matchedPrefix.length).trim();
  if (!body) return null;

  const spaceIdx = body.search(/\s/);
  const command = (spaceIdx === -1 ? body : body.slice(0, spaceIdx)).toLowerCase();
  const rawArgs = spaceIdx === -1 ? '' : body.slice(spaceIdx).trim();
  const args = rawArgs ? rawArgs.split(/\s+/) : [];

  return { prefix: matchedPrefix, command, args, rawArgs };
}

/**
 * Compute a random typing delay between minMs and maxMs.
 * @param {number} minMs
 * @param {number} maxMs
 * @returns {number}
 */
export function getTypingDelay(minMs, maxMs) {
  if (maxMs <= minMs) return Math.max(0, minMs);
  return Math.floor(Math.random() * (maxMs - minMs + 1)) + minMs;
}

/**
 * Modular command router with RBAC, scope, cooldown, and safe error handling.
 */
export class CommandHandler {
  /**
   * @param {object} deps
   * @param {object} deps.config
   * @param {object} deps.logger
   * @param {object} deps.permissionMiddleware
   * @param {import('../middleware/cooldown.js').CooldownManager} deps.cooldownManager
   * @param {Function} deps.replyFn
   * @param {Function} [deps.typingFn]
   * @param {object} [deps.services]
   */
  constructor({
    config,
    logger,
    permissionMiddleware,
    cooldownManager,
    replyFn,
    typingFn,
    services = {},
  }) {
    this.config = config;
    this.logger = logger.child('Command');
    this.permissionMiddleware = permissionMiddleware;
    this.cooldownManager = cooldownManager;
    this.replyFn = replyFn;
    this.typingFn = typingFn;
    this.services = services;

    this.commands = new Map();
    this.aliases = new Map();
    this.usageCounts = new Map();
  }

  recordCommandUsage(name) {
    const next = (this.usageCounts.get(name) || 0) + 1;
    this.usageCounts.set(name, next);
    if (this.services?.settingsRepo) {
      const saved = JSON.parse(this.services.settingsRepo.get('cmd_usage_stats', '{}'));
      saved[name] = (saved[name] || 0) + 1;
      this.services.settingsRepo.set('cmd_usage_stats', JSON.stringify(saved));
    }
  }

  getTopCommands(limit = 3) {
    let entries;
    if (this.services?.settingsRepo) {
      const saved = JSON.parse(this.services.settingsRepo.get('cmd_usage_stats', '{}'));
      entries = Object.entries(saved);
    } else {
      entries = [...this.usageCounts.entries()];
    }
    return entries
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([name, count]) => ({ name, count }));
  }

  /**
   * Register a command plugin and its optional aliases.
   * @param {object} plugin
   */
  register(plugin) {
    if (!plugin?.name || typeof plugin.execute !== 'function') {
      throw new Error('Plugin command harus memiliki properti name dan fungsi execute.');
    }
    const name = plugin.name.toLowerCase();
    this.commands.set(name, {
      category: 'general',
      description: '',
      aliases: [],
      cooldownMs: 0,
      scope: 'any',
      ...plugin,
      name,
    });

    if (Array.isArray(plugin.aliases)) {
      for (const alias of plugin.aliases) {
        this.aliases.set(String(alias).toLowerCase(), name);
      }
    }
  }

  /**
   * Look up a command plugin by primary name or alias.
   * @param {string} name
   * @returns {object|undefined}
   */
  get(name) {
    const key = String(name || '').toLowerCase();
    return this.commands.get(key) || this.commands.get(this.aliases.get(key));
  }

  /**
   * List all registered primary command plugins.
   * @returns {object[]}
   */
  listCommands() {
    return [...this.commands.values()];
  }

  /**
   * Process an incoming normalized message and execute matching command if authorized.
   * @param {object} msg
   * @returns {Promise<{ handled: boolean, reason?: string }>}
   */
  async handle(msg) {
    const parsed = parseCommand(msg?.text, this.config.bot.prefix);
    if (!parsed) return { handled: false };

    const plugin = this.get(parsed.command);
    if (!plugin) return { handled: false };

    const auth = this.permissionMiddleware.authorize({
      msg,
      requiredRole: plugin.role,
      requiredPermission: plugin.permission,
      isAiCommand: plugin.category === 'ai',
    });

    if (!auth.allowed) {
      if (!auth.silent && auth.reason) {
        await this.replyFn(msg, auth.reason);
      }
      return { handled: true, reason: 'auth_denied' };
    }

    const isGroupOnly = plugin.scope === 'group' || Boolean(plugin.groupOnly);
    const isPrivateOnly = plugin.scope === 'private' || Boolean(plugin.privateOnly);
    if (isGroupOnly) {
      const scopeCheck = requireGroup(msg);
      if (!scopeCheck.allowed) {
        await this.replyFn(msg, scopeCheck.reason);
        return { handled: true, reason: 'scope_denied' };
      }
    } else if (isPrivateOnly) {
      const scopeCheck = requirePrivate(msg);
      if (!scopeCheck.allowed) {
        await this.replyFn(msg, scopeCheck.reason);
        return { handled: true, reason: 'scope_denied' };
      }
    }

    if (plugin.cooldownMs > 0 && auth.user.role_name !== 'owner') {
      const cdKey = `${msg.senderJid}:${plugin.name}`;
      const cd = this.cooldownManager.consume(cdKey, plugin.cooldownMs);
      if (!cd.allowed) {
        const secs = Math.ceil(cd.remainingMs / 1000);
        await this.replyFn(msg, `Tunggu ${secs} detik sebelum menggunakan .${plugin.name} lagi.`);
        return { handled: true, reason: 'cooldown' };
      }
    }

    try {
      if (this.config.typing?.enabled && typeof this.typingFn === 'function') {
        const delayMs = getTypingDelay(this.config.typing.minMs, this.config.typing.maxMs);
        await this.typingFn(msg.chatId, delayMs);
      }

      await plugin.execute({
        msg,
        user: auth.user,
        args: parsed.args,
        rawArgs: parsed.rawArgs,
        prefix: parsed.prefix,
        command: parsed.command,
        reply: (text) => this.replyFn(msg, text),
        commandHandler: this,
        config: this.config,
        logger: this.logger,
        ...this.services,
      });

      this.recordCommandUsage(plugin.name);
      return { handled: true };
    } catch (err) {
      this.logger.error(`Error pada command .${plugin.name}`, { message: err?.message });
      await this.replyFn(msg, toSafeUserMessage(err));
      return { handled: true, reason: 'error' };
    }
  }
}
