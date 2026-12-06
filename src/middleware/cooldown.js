/**
 * In-memory per-user/per-command cooldown tracker.
 */
export class CooldownManager {
  constructor() {
    this.entries = new Map();
  }

  /**
   * Check remaining cooldown in milliseconds for a given key.
   * @param {string} key
   * @param {number} [now=Date.now()]
   * @returns {number} Remaining milliseconds (0 if ready)
   */
  getRemaining(key, now = Date.now()) {
    const expiresAt = this.entries.get(key);
    if (!expiresAt) return 0;
    if (now >= expiresAt) {
      this.entries.delete(key);
      return 0;
    }
    return expiresAt - now;
  }

  /**
   * Check and consume cooldown if ready.
   * @param {string} key
   * @param {number} cooldownMs
   * @param {number} [now=Date.now()]
   * @returns {{ allowed: boolean, remainingMs: number }}
   */
  consume(key, cooldownMs, now = Date.now()) {
    if (!cooldownMs || cooldownMs <= 0) {
      return { allowed: true, remainingMs: 0 };
    }
    const remainingMs = this.getRemaining(key, now);
    if (remainingMs > 0) {
      return { allowed: false, remainingMs };
    }
    this.entries.set(key, now + cooldownMs);
    return { allowed: true, remainingMs: 0 };
  }

  /**
   * Clear cooldown for a specific key.
   * @param {string} key
   */
  reset(key) {
    this.entries.delete(key);
  }
}
