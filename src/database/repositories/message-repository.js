/**
 * Repository for storing and retrieving selected conversation messages in SQLite.
 */
export class MessageRepository {
  /**
   * @param {import('node:sqlite').DatabaseSync} db
   */
  constructor(db) {
    this.db = db;
  }

  /**
   * Persist a conversation message turn.
   * @param {object} entry
   * @param {string} [entry.messageId='']
   * @param {string} entry.chatId
   * @param {string} entry.senderJid
   * @param {boolean} [entry.isGroup=false]
   * @param {string} entry.content
   * @param {'user'|'assistant'|'system'} [entry.role='user']
   */
  saveMessage({ messageId = '', chatId, senderJid, isGroup = false, content, role = 'user' }) {
    this.db
      .prepare(
        `INSERT INTO messages (message_id, chat_id, sender_jid, is_group, content, role)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run(messageId, chatId, senderJid, isGroup ? 1 : 0, content, role);
  }

  /**
   * Retrieve the most recent conversation turns for a chat in chronological order.
   * @param {string} chatId
   * @param {number} [limit=12]
   * @returns {Array<{role: string, content: string}>}
   */
  getRecentHistory(chatId, limit = 12) {
    const rows = this.db
      .prepare(
        `SELECT role, content
         FROM messages
         WHERE chat_id = ?
         ORDER BY id DESC
         LIMIT ?`
      )
      .all(chatId, limit);

    return rows.reverse().map((r) => ({ role: r.role, content: r.content }));
  }

  /**
   * Delete stored conversation history for a chat.
   * @param {string} chatId
   */
  clearChatHistory(chatId) {
    this.db.prepare('DELETE FROM messages WHERE chat_id = ?').run(chatId);
  }

  /**
   * Delete conversation messages older than the given retention period in days.
   * @param {number} [days=30]
   * @returns {number} Number of deleted rows
   */
  pruneOldMessages(days = 30) {
    const info = this.db
      .prepare(`DELETE FROM messages WHERE created_at < datetime('now', '-' || ? || ' days')`)
      .run(Math.max(1, Number.parseInt(days, 10) || 30));
    return info.changes;
  }
}
