import { AppError } from '../../core/error-handler.js';
import { MemoryRepository } from '../../database/repositories/memory-repository.js';
import { UserRepository } from '../../database/repositories/user-repository.js';

function tokenize(text) {
  return String(text || '')
    .toLowerCase()
    .split(/[^a-z0-9_]+/)
    .filter((t) => t.length >= 3);
}

function rankMemories(memories, query, limit = 5) {
  const tokens = tokenize(query);
  const scored = memories.map((mem) => {
    const haystack = `${mem.category} ${mem.content}`.toLowerCase();
    let hits = 0;
    for (const token of tokens) {
      if (haystack.includes(token)) hits += 1;
    }
    return { mem, score: hits * 10 + (mem.importance || 1) };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => s.mem);
}

/**
 * Parse optional "category: content" prefix from user input.
 * @param {string} raw
 * @returns {{ category: string, content: string }}
 */
export function parseCategoryContent(raw) {
  const trimmed = String(raw || '').trim();
  const match = trimmed.match(/^([a-zA-Z0-9_-]{2,20}):\s+(.+)$/);
  if (match) {
    return { category: match[1].toLowerCase(), content: match[2].trim() };
  }
  return { category: 'general', content: trimmed };
}

/**
 * Manages Personal, Group, and Long-Term Memories with strict privacy isolation.
 */
export class MemoryService {
  /**
   * @param {object} deps
   * @param {import('node:sqlite').DatabaseSync} deps.db
   * @param {import('../../database/repositories/settings-repository.js').SettingsRepository} deps.settingsRepo
   */
  constructor({ db, settingsRepo }) {
    this.repo = new MemoryRepository(db);
    this.users = new UserRepository(db);
    this.settingsRepo = settingsRepo;
  }

  /**
   * Save a personal memory for a specific user.
   */
  rememberPersonal({ senderJid, content, category = 'general', importance = 2 }) {
    const user = this.users.findByJid(senderJid);
    if (!user) {
      throw new AppError('Pengguna belum terdaftar.', { code: 'USER_NOT_FOUND' });
    }
    if (!content || !content.trim()) {
      throw new AppError('Isi memori kosong.', {
        code: 'EMPTY_MEMORY',
        userMessage: 'Tulis informasi yang ingin diingat.',
      });
    }
    return this.repo.addPersonalMemory({
      userId: user.id,
      category,
      content: content.trim(),
      importance,
    });
  }

  /**
   * Save a group-scoped memory for a specific group.
   */
  rememberGroup({ groupJid, groupName = '', content, category = 'general', importance = 2 }) {
    if (!content || !content.trim()) {
      throw new AppError('Isi memori grup kosong.', {
        code: 'EMPTY_MEMORY',
        userMessage: 'Tulis informasi grup yang ingin diingat.',
      });
    }
    const group = this.repo.ensureGroup(groupJid, groupName);
    return this.repo.addGroupMemory({
      groupId: group.id,
      category,
      content: content.trim(),
      importance,
    });
  }

  /**
   * Retrieve personal memories for senderJid (optionally filtered by query).
   */
  getPersonalMemories(senderJid, query = '') {
    const user = this.users.findByJid(senderJid);
    if (!user) return [];
    return query.trim()
      ? this.repo.searchPersonalMemories(user.id, query.trim())
      : this.repo.listPersonalMemories(user.id);
  }

  /**
   * Retrieve group memories for groupJid (optionally filtered by query).
   */
  getGroupMemories(groupJid, query = '') {
    const group = this.repo.ensureGroup(groupJid);
    return query.trim()
      ? this.repo.searchGroupMemories(group.id, query.trim())
      : this.repo.listGroupMemories(group.id);
  }

  /**
   * Delete one personal memory by ID, or 'all' to wipe all personal memories for senderJid.
   */
  forgetPersonal(senderJid, target) {
    const user = this.users.findByJid(senderJid);
    if (!user) return { deleted: 0 };

    if (String(target).toLowerCase() === 'all') {
      return { deleted: this.repo.clearPersonalMemories(user.id) };
    }

    const id = Number.parseInt(target, 10);
    if (Number.isNaN(id)) {
      throw new AppError('ID memori tidak valid.', {
        code: 'INVALID_MEMORY_ID',
        userMessage: 'Masukkan ID memori berupa angka atau `all`.',
      });
    }
    const ok = this.repo.deletePersonalMemory(id, user.id);
    return { deleted: ok ? 1 : 0 };
  }

  /**
   * Delete a group memory by ID for a specific group.
   */
  forgetGroup(groupJid, idRaw) {
    const id = Number.parseInt(idRaw, 10);
    if (Number.isNaN(id)) {
      throw new AppError('ID memori grup tidak valid.', {
        code: 'INVALID_MEMORY_ID',
        userMessage: 'Masukkan ID memori grup berupa angka.',
      });
    }
    const group = this.repo.ensureGroup(groupJid);
    return { deleted: this.repo.deleteGroupMemory(id, group.id) ? 1 : 0 };
  }

  /**
   * Check whether auto-memory is enabled for a user (default true).
   */
  isAutoMemoryEnabled(senderJid) {
    return this.settingsRepo.get(`automem:${senderJid}`, 'true') === 'true';
  }

  /**
   * Enable or disable auto-memory for a user.
   */
  setAutoMemory(senderJid, enabled) {
    this.settingsRepo.set(`automem:${senderJid}`, enabled ? 'true' : 'false');
  }

  /**
   * Build isolated memory context for AI prompts.
   * Privacy invariant: personal memories are NEVER injected into group chats,
   * and group memories are strictly scoped to chatId.
   * @param {object} params
   * @param {string} params.senderJid
   * @param {string} params.chatId
   * @param {boolean} params.isGroup
   * @param {string} params.query
   * @returns {string}
   */
  buildContextForChat({ senderJid, chatId, isGroup, query }) {
    if (isGroup) {
      const group = this.repo.ensureGroup(chatId);
      const allGroup = this.repo.listGroupMemories(group.id, 30);
      if (allGroup.length === 0) return '';
      const top = rankMemories(allGroup, query, 5);
      return top.map((m) => `- [Grup/${m.category}] ${m.content}`).join('\n');
    }

    const user = this.users.findByJid(senderJid);
    if (!user) return '';
    const allPersonal = this.repo.listPersonalMemories(user.id, 30);
    if (allPersonal.length === 0) return '';
    const top = rankMemories(allPersonal, query, 5);
    return top.map((m) => `- [${m.category}] ${m.content}`).join('\n');
  }
}
