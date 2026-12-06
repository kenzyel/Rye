/**
 * Repository for ai_providers configuration and ai_usage_logs telemetry.
 */
export class AiRepository {
  /**
   * @param {import('node:sqlite').DatabaseSync} db
   */
  constructor(db) {
    this.db = db;
  }

  /**
   * List all provider overrides stored in SQLite.
   * @returns {object[]}
   */
  listProviders() {
    return this.db
      .prepare('SELECT * FROM ai_providers ORDER BY is_primary DESC, priority ASC, name ASC')
      .all();
  }

  /**
   * Insert or update an AI provider configuration (never stores API keys).
   * @param {object} payload
   */
  upsertProvider({
    name,
    model,
    isPrimary = false,
    priority = 100,
    enabled = true,
    dailyLimit = 0,
  }) {
    if (isPrimary) {
      this.db.prepare('UPDATE ai_providers SET is_primary = 0').run();
    }

    this.db
      .prepare(
        `INSERT INTO ai_providers (name, model, is_primary, priority, enabled, daily_limit, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
         ON CONFLICT(name) DO UPDATE SET
           model = excluded.model,
           is_primary = excluded.is_primary,
           priority = excluded.priority,
           enabled = excluded.enabled,
           daily_limit = excluded.daily_limit,
           updated_at = datetime('now')`
      )
      .run(name, model, isPrimary ? 1 : 0, priority, enabled ? 1 : 0, dailyLimit);
  }

  /**
   * Log an AI invocation attempt (success or failed).
   * @param {object} entry
   */
  logUsage({
    userId = null,
    providerName,
    model,
    promptTokens = 0,
    completionTokens = 0,
    status = 'success',
  }) {
    this.db
      .prepare(
        `INSERT INTO ai_usage_logs (user_id, provider_name, model, prompt_tokens, completion_tokens, status)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run(userId, providerName, model, promptTokens, completionTokens, status);
  }

  /**
   * Count today's successful AI calls for a provider.
   * @param {string} providerName
   * @returns {number}
   */
  getDailyUsageCount(providerName) {
    const row = this.db
      .prepare(
        `SELECT COUNT(*) AS cnt
         FROM ai_usage_logs
         WHERE provider_name = ? AND status = 'success' AND date(created_at) = date('now')`
      )
      .get(providerName);
    return row?.cnt || 0;
  }
}
