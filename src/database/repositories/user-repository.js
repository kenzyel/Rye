import { AppError } from '../../core/error-handler.js';

/**
 * Repository for reading and mutating user and role records.
 */
export class UserRepository {
  /**
   * @param {import('node:sqlite').DatabaseSync} db
   */
  constructor(db) {
    this.db = db;
  }

  /**
   * Find a user with their role metadata by JID.
   * @param {string} jid
   * @returns {object|undefined}
   */
  findByJid(jid) {
    return this.db
      .prepare(
        `SELECT u.id, u.jid, u.phone, u.name, u.role_id, r.name AS role_name, r.priority AS role_priority,
                u.created_at, u.updated_at
         FROM users u
         JOIN roles r ON r.id = u.role_id
         WHERE u.jid = ?`
      )
      .get(jid);
  }

  /**
   * Find a user with their role metadata by real phone digits.
   * @param {string} phone
   * @returns {object|undefined}
   */
  findByPhone(phone) {
    if (!phone) return undefined;
    return this.db
      .prepare(
        `SELECT u.id, u.jid, u.phone, u.name, u.role_id, r.name AS role_name, r.priority AS role_priority,
                u.created_at, u.updated_at
         FROM users u
         JOIN roles r ON r.id = u.role_id
         WHERE u.phone = ?
         ORDER BY r.priority DESC, u.id ASC
         LIMIT 1`
      )
      .get(phone);
  }

  /**
   * Create or update a user record. Defaults new users to the 'member' role.
   * @param {object} payload
   * @param {string} payload.jid
   * @param {string} payload.phone
   * @param {string} [payload.name='']
   * @param {string} [payload.roleName='member']
   * @returns {object}
   */
  upsertUser({ jid, phone, name = '', roleName = 'member' }) {
    const role = this.db.prepare('SELECT id FROM roles WHERE name = ?').get(roleName);
    if (!role) {
      throw new AppError(`Role '${roleName}' tidak ditemukan`, { code: 'ROLE_NOT_FOUND' });
    }

    this.db
      .prepare(
        `INSERT INTO users (jid, phone, name, role_id)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(jid) DO UPDATE SET
           phone = excluded.phone,
           name = CASE WHEN excluded.name != '' THEN excluded.name ELSE users.name END,
           updated_at = datetime('now')`
      )
      .run(jid, phone, name, role.id);

    return this.findByJid(jid);
  }

  /**
   * Update a user's role by JID.
   * @param {string} jid
   * @param {string} roleName
   * @returns {object|undefined}
   */
  setRole(jid, roleName) {
    const role = this.db.prepare('SELECT id FROM roles WHERE name = ?').get(roleName);
    if (!role) {
      throw new AppError(`Role '${roleName}' tidak ditemukan`, { code: 'ROLE_NOT_FOUND' });
    }

    this.db
      .prepare(`UPDATE users SET role_id = ?, updated_at = datetime('now') WHERE jid = ?`)
      .run(role.id, jid);

    return this.findByJid(jid);
  }

  /**
   * List users assigned to a given role.
   * @param {string} roleName
   * @returns {object[]}
   */
  listByRole(roleName) {
    return this.db
      .prepare(
        `SELECT u.id, u.jid, u.phone, u.name, r.name AS role_name
         FROM users u
         JOIN roles r ON r.id = u.role_id
         WHERE r.name = ?
         ORDER BY u.id ASC`
      )
      .all(roleName);
  }
}
