/**
 * Repository for personal_memories and group_memories in SQLite.
 */
export class MemoryRepository {
  /**
   * @param {import('node:sqlite').DatabaseSync} db
   */
  constructor(db) {
    this.db = db;
  }

  /**
   * Ensure a group record exists in the groups table and return it.
   * @param {string} jid
   * @param {string} [name='']
   * @returns {object}
   */
  ensureGroup(jid, name = '') {
    this.db
      .prepare(
        `INSERT INTO groups (jid, name)
         VALUES (?, ?)
         ON CONFLICT(jid) DO UPDATE SET
           name = CASE WHEN excluded.name != '' THEN excluded.name ELSE groups.name END,
           updated_at = datetime('now')`
      )
      .run(jid, name);

    return this.db.prepare('SELECT * FROM groups WHERE jid = ?').get(jid);
  }

  /**
   * Add a personal memory entry for a specific user.
   */
  addPersonalMemory({ userId, category = 'general', content, importance = 1 }) {
    const info = this.db
      .prepare(
        `INSERT INTO personal_memories (user_id, category, content, importance)
         VALUES (?, ?, ?, ?)`
      )
      .run(userId, category, content, importance);

    return this.db
      .prepare('SELECT * FROM personal_memories WHERE id = ?')
      .get(info.lastInsertRowid);
  }

  /**
   * List personal memories for a specific user.
   */
  listPersonalMemories(userId, limit = 20) {
    return this.db
      .prepare(
        `SELECT * FROM personal_memories
         WHERE user_id = ?
         ORDER BY importance DESC, id DESC
         LIMIT ?`
      )
      .all(userId, limit);
  }

  /**
   * Search personal memories for a specific user by keyword.
   */
  searchPersonalMemories(userId, keyword, limit = 10) {
    return this.db
      .prepare(
        `SELECT * FROM personal_memories
         WHERE user_id = ? AND (content LIKE ? OR category LIKE ?)
         ORDER BY importance DESC, id DESC
         LIMIT ?`
      )
      .all(userId, `%${keyword}%`, `%${keyword}%`, limit);
  }

  /**
   * Update a personal memory entry owned by userId.
   */
  updatePersonalMemory(id, userId, { content, category, importance }) {
    const existing = this.db
      .prepare('SELECT * FROM personal_memories WHERE id = ? AND user_id = ?')
      .get(id, userId);
    if (!existing) return null;

    this.db
      .prepare(
        `UPDATE personal_memories
         SET content = ?, category = ?, importance = ?, updated_at = datetime('now')
         WHERE id = ? AND user_id = ?`
      )
      .run(
        content ?? existing.content,
        category ?? existing.category,
        importance ?? existing.importance,
        id,
        userId
      );

    return this.db.prepare('SELECT * FROM personal_memories WHERE id = ?').get(id);
  }

  /**
   * Delete a single personal memory owned by userId.
   * @returns {boolean}
   */
  deletePersonalMemory(id, userId) {
    const info = this.db
      .prepare('DELETE FROM personal_memories WHERE id = ? AND user_id = ?')
      .run(id, userId);
    return info.changes > 0;
  }

  /**
   * Delete all personal memories owned by userId.
   * @returns {number}
   */
  clearPersonalMemories(userId) {
    const info = this.db
      .prepare('DELETE FROM personal_memories WHERE user_id = ?')
      .run(userId);
    return info.changes;
  }

  /**
   * Add a group memory entry for a specific group.
   */
  addGroupMemory({ groupId, category = 'general', content, importance = 1 }) {
    const info = this.db
      .prepare(
        `INSERT INTO group_memories (group_id, category, content, importance)
         VALUES (?, ?, ?, ?)`
      )
      .run(groupId, category, content, importance);

    return this.db
      .prepare('SELECT * FROM group_memories WHERE id = ?')
      .get(info.lastInsertRowid);
  }

  /**
   * List group memories for a specific group.
   */
  listGroupMemories(groupId, limit = 20) {
    return this.db
      .prepare(
        `SELECT * FROM group_memories
         WHERE group_id = ?
         ORDER BY importance DESC, id DESC
         LIMIT ?`
      )
      .all(groupId, limit);
  }

  /**
   * Search group memories for a specific group by keyword.
   */
  searchGroupMemories(groupId, keyword, limit = 10) {
    return this.db
      .prepare(
        `SELECT * FROM group_memories
         WHERE group_id = ? AND (content LIKE ? OR category LIKE ?)
         ORDER BY importance DESC, id DESC
         LIMIT ?`
      )
      .all(groupId, `%${keyword}%`, `%${keyword}%`, limit);
  }

  /**
   * Delete a single group memory belonging to groupId.
   * @returns {boolean}
   */
  deleteGroupMemory(id, groupId) {
    const info = this.db
      .prepare('DELETE FROM group_memories WHERE id = ? AND group_id = ?')
      .run(id, groupId);
    return info.changes > 0;
  }
}
