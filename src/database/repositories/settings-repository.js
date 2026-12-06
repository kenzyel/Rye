/**
 * Repository for global bot_settings key-value pairs.
 */
export class SettingsRepository {
  /**
   * @param {import('node:sqlite').DatabaseSync} db
   */
  constructor(db) {
    this.db = db;
  }

  /**
   * Get a setting value by key, or return fallback if not set.
   * @param {string} key
   * @param {string|null} [fallback=null]
   * @returns {string|null}
   */
  get(key, fallback = null) {
    const row = this.db.prepare('SELECT value FROM bot_settings WHERE key = ?').get(key);
    return row ? row.value : fallback;
  }

  /**
   * Insert or update a setting value.
   * @param {string} key
   * @param {string} value
   */
  set(key, value) {
    this.db
      .prepare(
        `INSERT INTO bot_settings (key, value, updated_at)
         VALUES (?, ?, datetime('now'))
         ON CONFLICT(key) DO UPDATE SET
           value = excluded.value,
           updated_at = datetime('now')`
      )
      .run(key, String(value));
  }

  /**
   * Return all bot settings as a plain key-value object.
   * @returns {Record<string, string>}
   */
  getAll() {
    const rows = this.db.prepare('SELECT key, value FROM bot_settings ORDER BY key ASC').all();
    return Object.fromEntries(rows.map((r) => [r.key, r.value]));
  }
}
