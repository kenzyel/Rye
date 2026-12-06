/**
 * Repository for groups, group_settings, and warnings tables in SQLite.
 */
export class GroupRepository {
  /**
   * @param {import('node:sqlite').DatabaseSync} db
   */
  constructor(db) {
    this.db = db;
  }

  /**
   * Ensure a group row exists and optionally update its metadata.
   * @param {string} jid
   * @param {object} [meta]
   * @returns {object}
   */
  ensureGroup(jid, meta = {}) {
    this.db
      .prepare(
        `INSERT INTO groups (jid, name, description, rules)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(jid) DO UPDATE SET
           name = CASE WHEN excluded.name != '' THEN excluded.name ELSE groups.name END,
           description = CASE WHEN excluded.description != '' THEN excluded.description ELSE groups.description END,
           rules = CASE WHEN excluded.rules != '' THEN excluded.rules ELSE groups.rules END,
           updated_at = datetime('now')`
      )
      .run(jid, meta.name || '', meta.description || '', meta.rules || '');

    return this.db.prepare('SELECT * FROM groups WHERE jid = ?').get(jid);
  }

  /**
   * Update group rules text.
   */
  setRules(jid, rules) {
    const group = this.ensureGroup(jid);
    this.db
      .prepare("UPDATE groups SET rules = ?, updated_at = datetime('now') WHERE id = ?")
      .run(rules, group.id);
    return this.db.prepare('SELECT * FROM groups WHERE id = ?').get(group.id);
  }

  /**
   * Get a single setting for a group.
   */
  getSetting(groupJid, key, fallback = null) {
    const group = this.ensureGroup(groupJid);
    const row = this.db
      .prepare('SELECT value FROM group_settings WHERE group_id = ? AND key = ?')
      .get(group.id, key);
    return row ? row.value : fallback;
  }

  /**
   * Set a single setting for a group.
   */
  setSetting(groupJid, key, value) {
    const group = this.ensureGroup(groupJid);
    this.db
      .prepare(
        `INSERT INTO group_settings (group_id, key, value, updated_at)
         VALUES (?, ?, ?, datetime('now'))
         ON CONFLICT(group_id, key) DO UPDATE SET
           value = excluded.value,
           updated_at = datetime('now')`
      )
      .run(group.id, key, String(value));
  }

  /**
   * Get all settings for a group as a plain object.
   */
  getAllSettings(groupJid) {
    const group = this.ensureGroup(groupJid);
    const rows = this.db
      .prepare('SELECT key, value FROM group_settings WHERE group_id = ?')
      .all(group.id);
    return Object.fromEntries(rows.map((r) => [r.key, r.value]));
  }

  /**
   * Record a moderation warning for a user in a group and return total count.
   */
  addWarning({ groupJid, userId, reason, issuedBy }) {
    const group = this.ensureGroup(groupJid);
    this.db
      .prepare(
        'INSERT INTO warnings (group_id, user_id, reason, issued_by) VALUES (?, ?, ?, ?)'
      )
      .run(group.id, userId, reason, issuedBy);

    return this.getWarningsCount(groupJid, userId);
  }

  /**
   * Count total warnings for a user in a group.
   */
  getWarningsCount(groupJid, userId) {
    const group = this.ensureGroup(groupJid);
    const row = this.db
      .prepare('SELECT COUNT(*) AS cnt FROM warnings WHERE group_id = ? AND user_id = ?')
      .get(group.id, userId);
    return row?.cnt || 0;
  }

  /**
   * Clear warnings for a user in a group.
   */
  resetWarnings(groupJid, userId) {
    const group = this.ensureGroup(groupJid);
    const info = this.db
      .prepare('DELETE FROM warnings WHERE group_id = ? AND user_id = ?')
      .run(group.id, userId);
    return info.changes;
  }
}
