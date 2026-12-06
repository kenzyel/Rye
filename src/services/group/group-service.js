import { GroupRepository } from '../../database/repositories/group-repository.js';

export const DEFAULT_GROUP_SETTINGS = Object.freeze({
  welcome: 'false',
  antilink: 'false',
  antispam: 'false',
  antitoxic: 'false',
  ai_enabled: 'true',
  games_enabled: 'true',
  max_warnings: '3',
  welcome_text: 'Selamat datang {user} di *{group}*!',
  goodbye_text: 'Sampai jumpa {user}!',
});

const LINK_REGEX = /(https?:\/\/[^\s]+|chat\.whatsapp\.com\/[a-zA-Z0-9]+)/i;
const DEFAULT_TOXIC_WORDS = ['anjing', 'bangsat', 'kontol', 'memek', 'tolol', 'goblok'];

/**
 * Coordinates group settings, welcome/goodbye greetings, and moderation.
 */
export class GroupService {
  /**
   * @param {object} deps
   * @param {import('node:sqlite').DatabaseSync} deps.db
   * @param {import('../user/permission-service.js').PermissionService} deps.permissionService
   */
  constructor({ db, permissionService }) {
    this.repo = new GroupRepository(db);
    this.permissionService = permissionService;
    this.floodTracker = new Map();
  }

  getSetting(groupJid, key) {
    return this.repo.getSetting(groupJid, key, DEFAULT_GROUP_SETTINGS[key] ?? null);
  }

  setSetting(groupJid, key, value) {
    this.repo.setSetting(groupJid, key, value);
  }

  isEnabled(groupJid, key) {
    return this.getSetting(groupJid, key) === 'true';
  }

  getEffectiveSettings(groupJid) {
    return {
      ...DEFAULT_GROUP_SETTINGS,
      ...this.repo.getAllSettings(groupJid),
    };
  }

  /**
   * Format a welcome/goodbye template replacing {user} and {group}.
   */
  formatGreeting(template, { userTag, groupName }) {
    return String(template || '')
      .replace(/\{user\}/gi, userTag)
      .replace(/\{group\}/gi, groupName);
  }

  /**
   * Build greeting message payload for Baileys group-participants.update events.
   * @param {object} event
   * @param {string} groupName
   * @returns {{ text: string, mentions: string[] }|null}
   */
  buildParticipantGreeting(event, groupName = 'Grup') {
    if (!event?.id || !Array.isArray(event.participants) || event.participants.length === 0) {
      return null;
    }
    if (!this.isEnabled(event.id, 'welcome')) return null;

    if (event.action === 'add') {
      const tpl = this.getSetting(event.id, 'welcome_text');
      const tags = event.participants.map((jid) => `@${jid.split('@')[0]}`).join(', ');
      return {
        text: this.formatGreeting(tpl, { userTag: tags, groupName }),
        mentions: event.participants,
      };
    }

    if (event.action === 'remove') {
      const tpl = this.getSetting(event.id, 'goodbye_text');
      const tags = event.participants.map((jid) => `@${jid.split('@')[0]}`).join(', ');
      return {
        text: this.formatGreeting(tpl, { userTag: tags, groupName }),
        mentions: event.participants,
      };
    }

    return null;
  }

  /**
   * Check an incoming group message against active moderation rules.
   * @param {object} params
   * @param {object} params.msg
   * @param {boolean} [params.isExempt=false] True for group admins or bot owner
   * @param {string[]} [params.toxicWords]
   * @param {number} [params.now=Date.now()]
   * @returns {{ violated: boolean, rule?: string, warningCount?: number, maxWarnings?: number, shouldKick?: boolean }}
   */
  evaluateModeration({
    msg,
    isExempt = false,
    toxicWords = DEFAULT_TOXIC_WORDS,
    now = Date.now(),
  }) {
    if (!msg?.isGroup || msg.fromMe || isExempt) {
      return { violated: false };
    }

    const user = this.permissionService.ensureUser({
      jid: msg.senderJid,
      name: msg.pushName,
    });
    if (user.role_name === 'owner' || user.role_name === 'admin') {
      return { violated: false };
    }

    let violatedRule = null;
    const text = msg.text || '';

    if (this.isEnabled(msg.chatId, 'antilink') && LINK_REGEX.test(text)) {
      violatedRule = 'anti-link';
    } else if (this.isEnabled(msg.chatId, 'antitoxic')) {
      const lower = text.toLowerCase();
      if (toxicWords.some((w) => new RegExp(`\\b${w}\\b`, 'i').test(lower))) {
        violatedRule = 'anti-toxic';
      }
    }

    if (!violatedRule && this.isEnabled(msg.chatId, 'antispam')) {
      const key = `${msg.chatId}:${msg.senderJid}`;
      const timestamps = (this.floodTracker.get(key) || []).filter((ts) => now - ts < 6000);
      timestamps.push(now);
      this.floodTracker.set(key, timestamps);
      if (timestamps.length >= 6) {
        violatedRule = 'anti-spam';
        this.floodTracker.set(key, []);
      }
    }

    if (!violatedRule) {
      return { violated: false };
    }

    const warningCount = this.repo.addWarning({
      groupJid: msg.chatId,
      userId: user.id,
      reason: violatedRule,
      issuedBy: 'system',
    });
    const maxWarnings = Number.parseInt(this.getSetting(msg.chatId, 'max_warnings'), 10) || 3;

    return {
      violated: true,
      rule: violatedRule,
      warningCount,
      maxWarnings,
      shouldKick: warningCount >= maxWarnings,
    };
  }
}
