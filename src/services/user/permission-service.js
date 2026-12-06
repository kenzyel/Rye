import { AppError } from '../../core/error-handler.js';
import { UserRepository } from '../../database/repositories/user-repository.js';

/**
 * Extract digits-only phone number from a WhatsApp JID.
 * @param {string} jid
 * @returns {string}
 */
export function jidToPhone(jid) {
  return String(jid || '').split('@')[0].split(':')[0].replace(/\D/g, '');
}

/**
 * Manages RBAC roles, granular per-user permissions, and bans.
 */
export class PermissionService {
  /**
   * @param {object} deps
   * @param {import('node:sqlite').DatabaseSync} deps.db
   * @param {string[]} [deps.ownerNumbers]
   */
  constructor({ db, ownerNumbers = [] }) {
    this.db = db;
    this.users = new UserRepository(db);
    this.ownerPhones = new Set(
      ownerNumbers.map((n) => String(n).replace(/\D/g, '')).filter((n) => n && !n.includes('x'))
    );
  }

  /**
   * Ensure a user exists in SQLite; promotes configured owner numbers automatically.
   * @param {object} payload
   * @param {string} payload.jid
   * @param {string} [payload.name='']
   * @returns {object}
   */
  ensureUser({ jid, altJid = '', name = '', defaultRole = 'member' }) {
    const isRealJid = String(jid || '').endsWith('@s.whatsapp.net');
    const isRealAlt = String(altJid || '').endsWith('@s.whatsapp.net');
    const realPhone = isRealAlt ? jidToPhone(altJid) : isRealJid ? jidToPhone(jid) : '';
    const phone = realPhone || jidToPhone(altJid) || jidToPhone(jid);

    const isConfiguredOwner =
      this.ownerPhones.has(jidToPhone(jid)) || (altJid && this.ownerPhones.has(jidToPhone(altJid)));

    const existing = this.users.findByJid(jid);
    if (existing) {
      if (isConfiguredOwner && existing.role_name !== 'owner') {
        this.users.setRole(jid, 'owner');
      }
      // If we now know the real phone and a pre-registered record exists for that phone, sync its role
      if (realPhone) {
        const byPhone = this.users.findByPhone(realPhone);
        if (byPhone && byPhone.jid !== jid && byPhone.role_priority > existing.role_priority) {
          this.users.setRole(jid, byPhone.role_name);
        }
      }
      const nextPhone = realPhone || existing.phone || phone;
      if ((name && name !== existing.name) || (realPhone && existing.phone !== realPhone)) {
        return this.users.upsertUser({
          jid,
          phone: nextPhone,
          name: name || existing.name,
          roleName: this.users.findByJid(jid)?.role_name || existing.role_name,
        });
      }
      return this.users.findByJid(jid);
    }

    // Check if owner/admin already pre-added this user by their real phone number
    const preAdded = realPhone ? this.users.findByPhone(realPhone) : undefined;
    const roleName = isConfiguredOwner
      ? 'owner'
      : preAdded
        ? preAdded.role_name
        : defaultRole;
    return this.users.upsertUser({
      jid,
      phone,
      name: name || preAdded?.name || '',
      roleName,
    });
  }

  /**
   * Check whether a user is currently banned (by role or active ban record).
   * @param {string} jid
   * @returns {boolean}
   */
  isBanned(jid) {
    const user = this.users.findByJid(jid);
    if (!user) return false;
    if (user.role_name === 'banned') return true;

    const banRow = this.db
      .prepare(
        `SELECT id FROM banned_users
         WHERE user_id = ? AND (expires_at IS NULL OR expires_at > datetime('now'))`
      )
      .get(user.id);
    return Boolean(banRow);
  }

  /**
   * Check whether a user has a specific granular permission.
   * User-level overrides take precedence over role-level permissions.
   * @param {string} jid
   * @param {string} permissionName
   * @returns {boolean}
   */
  hasPermission(jid, permissionName) {
    const user = this.users.findByJid(jid);
    if (!user) return false;
    if (user.role_name === 'owner') return true;
    if (this.isBanned(jid)) return false;

    const override = this.db
      .prepare(
        `SELECT up.allowed
         FROM user_permissions up
         JOIN permissions p ON p.id = up.permission_id
         WHERE up.user_id = ? AND p.name = ?`
      )
      .get(user.id, permissionName);

    if (override !== undefined) {
      return Boolean(override.allowed);
    }

    const rolePerm = this.db
      .prepare(
        `SELECT 1 AS ok
         FROM role_permissions rp
         JOIN permissions p ON p.id = rp.permission_id
         WHERE rp.role_id = ? AND p.name = ?`
      )
      .get(user.role_id, permissionName);

    return Boolean(rolePerm);
  }

  /**
   * Set an explicit allow or deny override for a user on a permission.
   * @param {string} jid
   * @param {string} permissionName
   * @param {boolean} [allowed=true]
   */
  setUserPermission(jid, permissionName, allowed = true) {
    const user = this.ensureUser({ jid });
    const perm = this.db.prepare('SELECT id FROM permissions WHERE name = ?').get(permissionName);
    if (!perm) {
      throw new AppError(`Permission '${permissionName}' tidak ditemukan`, {
        code: 'PERMISSION_NOT_FOUND',
      });
    }

    this.db
      .prepare(
        `INSERT INTO user_permissions (user_id, permission_id, allowed)
         VALUES (?, ?, ?)
         ON CONFLICT(user_id, permission_id) DO UPDATE SET allowed = excluded.allowed`
      )
      .run(user.id, perm.id, allowed ? 1 : 0);
  }

  /**
   * Remove a user-level permission override so role defaults apply again.
   * @param {string} jid
   * @param {string} permissionName
   */
  revokeUserPermission(jid, permissionName) {
    const user = this.users.findByJid(jid);
    if (!user) return;
    const perm = this.db.prepare('SELECT id FROM permissions WHERE name = ?').get(permissionName);
    if (!perm) return;

    this.db
      .prepare('DELETE FROM user_permissions WHERE user_id = ? AND permission_id = ?')
      .run(user.id, perm.id);
  }

  /**
   * Change a user's role.
   * @param {string} jid
   * @param {string} roleName
   * @returns {object}
   */
  setUserRole(jid, roleName) {
    this.ensureUser({ jid });
    return this.users.setRole(jid, roleName);
  }

  /**
   * Ban a user with an optional reason and expiration timestamp.
   * @param {string} jid
   * @param {object} [options]
   * @param {string} [options.reason='']
   * @param {string} [options.bannedBy='']
   * @param {string|null} [options.expiresAt=null]
   */
  banUser(jid, { reason = '', bannedBy = '', expiresAt = null } = {}) {
    const user = this.ensureUser({ jid });
    if (user.role_name === 'owner') {
      throw new AppError('Owner tidak dapat diblokir.', {
        code: 'CANNOT_BAN_OWNER',
        userMessage: 'Owner tidak dapat diblokir.',
      });
    }

    this.db
      .prepare(
        `INSERT INTO banned_users (user_id, reason, banned_by, expires_at)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(user_id) DO UPDATE SET
           reason = excluded.reason,
           banned_by = excluded.banned_by,
           expires_at = excluded.expires_at`
      )
      .run(user.id, reason, bannedBy, expiresAt);
  }

  /**
   * Lift a ban on a user and restore 'member' role if their role was 'banned'.
   * @param {string} jid
   */
  unbanUser(jid) {
    const user = this.users.findByJid(jid);
    if (!user) return;
    this.db.prepare('DELETE FROM banned_users WHERE user_id = ?').run(user.id);
    if (user.role_name === 'banned') {
      this.users.setRole(jid, 'member');
    }
  }

  /**
   * Return all effective permission names for a user.
   * @param {string} jid
   * @returns {string[]}
   */
  getEffectivePermissions(jid) {
    const allPerms = this.db.prepare('SELECT name FROM permissions ORDER BY name ASC').all();
    return allPerms.map((p) => p.name).filter((name) => this.hasPermission(jid, name));
  }
}
