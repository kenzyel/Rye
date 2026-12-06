import crypto from 'node:crypto';

/**
 * Repository for user_profiles (registration, level, limit, energy, economy, birthday).
 */
export class ProfileRepository {
  /**
   * @param {import('node:sqlite').DatabaseSync} db
   */
  constructor(db) {
    this.db = db;
  }

  /**
   * Ensure a profile row exists for userId and return it.
   * @param {number} userId
   * @param {string} [displayName='']
   * @returns {object}
   */
  ensureProfile(userId, displayName = '') {
    let row = this.db.prepare('SELECT * FROM user_profiles WHERE user_id = ?').get(userId);
    if (!row) {
      const refCode = `RYE${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
      this.db
        .prepare(
          `INSERT INTO user_profiles (user_id, display_name, referral_code)
           VALUES (?, ?, ?)`
        )
        .run(userId, displayName, refCode);
      row = this.db.prepare('SELECT * FROM user_profiles WHERE user_id = ?').get(userId);
    }
    return row;
  }

  register(userId, { name, age }) {
    this.ensureProfile(userId, name);
    this.db
      .prepare(
        `UPDATE user_profiles
         SET registered = 1, display_name = ?, age = ?, updated_at = datetime('now')
         WHERE user_id = ?`
      )
      .run(name, age, userId);
    return this.ensureProfile(userId);
  }

  unregister(userId) {
    this.ensureProfile(userId);
    this.db
      .prepare("UPDATE user_profiles SET registered = 0, updated_at = datetime('now') WHERE user_id = ?")
      .run(userId);
  }

  setBirthday(userId, birthday) {
    this.ensureProfile(userId);
    this.db
      .prepare("UPDATE user_profiles SET birthday = ?, updated_at = datetime('now') WHERE user_id = ?")
      .run(birthday, userId);
  }

  listBirthdays() {
    return this.db
      .prepare(
        `SELECT up.display_name, up.birthday, u.phone
         FROM user_profiles up
         JOIN users u ON u.id = up.user_id
         WHERE up.birthday != ''
         ORDER BY up.birthday ASC`
      )
      .all();
  }

  addStats(userId, { exp = 0, balance = 0, bank = 0, limitDelta = 0, energyDelta = 0 }) {
    const p = this.ensureProfile(userId);
    let nextExp = Math.max(0, p.exp + exp);
    let nextLevel = p.level;
    while (nextExp >= nextLevel * 100) {
      nextExp -= nextLevel * 100;
      nextLevel += 1;
    }
    const nextBalance = Math.max(0, p.balance + balance);
    const nextBank = Math.max(0, p.bank + bank);
    const nextLimit = Math.max(0, p.limit_count + limitDelta);
    const nextEnergy = Math.max(0, Math.min(200, p.energy + energyDelta));

    this.db
      .prepare(
        `UPDATE user_profiles
         SET level = ?, exp = ?, balance = ?, bank = ?, limit_count = ?, energy = ?, updated_at = datetime('now')
         WHERE user_id = ?`
      )
      .run(nextLevel, nextExp, nextBalance, nextBank, nextLimit, nextEnergy, userId);

    return this.ensureProfile(userId);
  }

  setClaimDate(userId, field, dateStr) {
    const col = field === 'weekly' ? 'last_weekly' : 'last_daily';
    this.ensureProfile(userId);
    this.db
      .prepare(`UPDATE user_profiles SET ${col} = ?, updated_at = datetime('now') WHERE user_id = ?`)
      .run(dateStr, userId);
  }

  getLeaderboard(orderBy = 'balance', limit = 10) {
    const allowed = { balance: 'balance DESC', level: 'level DESC, exp DESC' };
    const clause = allowed[orderBy] || allowed.balance;
    return this.db
      .prepare(
        `SELECT up.display_name, up.level, up.exp, up.balance, up.bank, u.phone
         FROM user_profiles up
         JOIN users u ON u.id = up.user_id
         ORDER BY ${clause}
         LIMIT ?`
      )
      .all(limit);
  }
}
