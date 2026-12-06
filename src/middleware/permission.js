const ROLE_PRIORITY = Object.freeze({
  banned: 0,
  guest: 1,
  member: 10,
  premium: 50,
  admin: 80,
  owner: 100,
});

/**
 * Evaluate whether the current bot operational mode allows processing a message.
 * @param {object} params
 * @param {string} params.mode
 * @param {boolean} params.isGroup
 * @param {boolean} params.isOwner
 * @param {boolean} [params.isAiCommand=false]
 * @returns {{ allowed: boolean, silent?: boolean, reason?: string }}
 */
export function checkModeAccess({ mode, isGroup, isOwner, isAiCommand = false }) {
  switch (mode) {
    case 'silent':
      return { allowed: false, silent: true };
    case 'maintenance':
      return isOwner
        ? { allowed: true }
        : { allowed: false, reason: 'Bot sedang dalam mode pemeliharaan.' };
    case 'self':
      return isOwner ? { allowed: true } : { allowed: false, silent: true };
    case 'group_only':
      return isGroup || isOwner
        ? { allowed: true }
        : { allowed: false, reason: 'Bot saat ini hanya aktif di grup.' };
    case 'private_only':
      return !isGroup || isOwner
        ? { allowed: true }
        : { allowed: false, reason: 'Bot saat ini hanya aktif di chat pribadi.' };
    case 'ai_only':
      return isAiCommand || isOwner
        ? { allowed: true }
        : { allowed: false, reason: 'Bot saat ini hanya melayani perintah AI.' };
    case 'public':
    default:
      return { allowed: true };
  }
}

/**
 * Create an access control middleware backed by PermissionService and current bot mode.
 * @param {object} deps
 * @param {import('../services/user/permission-service.js').PermissionService} deps.permissionService
 * @param {() => string} deps.getMode
 * @returns {object}
 */
export function createPermissionMiddleware({ permissionService, getMode, isWhitelistEnabled }) {
  return {
    /**
     * Authorize an incoming message against mode, ban status, role, and permission.
     * @param {object} params
     * @param {object} params.msg
     * @param {string} [params.requiredRole]
     * @param {string} [params.requiredPermission]
     * @param {boolean} [params.isAiCommand=false]
     * @returns {{ allowed: boolean, user: object, silent?: boolean, reason?: string }}
     */
    authorize({ msg, requiredRole, requiredPermission, isAiCommand = false }) {
      const whitelistOn = Boolean(isWhitelistEnabled?.());
      const user = permissionService.ensureUser({
        jid: msg.senderJid,
        altJid: msg.senderAltJid || '',
        name: msg.pushName,
        defaultRole: whitelistOn ? 'guest' : 'member',
      });
      const isOwner = user.role_name === 'owner' || Boolean(msg.fromMe);

      if (!isOwner && permissionService.isBanned(msg.senderJid)) {
        return {
          allowed: false,
          user,
          silent: true,
          reason: 'Akses Anda dibatasi.',
        };
      }

      if (!isOwner && user.role_name === 'guest') {
        return {
          allowed: false,
          user,
          reason: 'Akses ditolak. Nomor Anda belum terdaftar di bot ini. Hubungi Owner/Admin untuk mendapatkan akses.',
        };
      }

      const modeCheck = checkModeAccess({
        mode: getMode(),
        isGroup: msg.isGroup,
        isOwner,
        isAiCommand,
      });
      if (!modeCheck.allowed) {
        return { ...modeCheck, user };
      }

      if (requiredRole && !isOwner) {
        const minPriority = ROLE_PRIORITY[requiredRole] ?? 100;
        if (user.role_priority < minPriority) {
          return {
            allowed: false,
            user,
            reason: `Perintah ini membutuhkan role minimal '${requiredRole}'.`,
          };
        }
      }

      if (
        requiredPermission &&
        !isOwner &&
        !permissionService.hasPermission(msg.senderJid, requiredPermission)
      ) {
        return {
          allowed: false,
          user,
          reason: `Anda tidak memiliki izin '${requiredPermission}'.`,
        };
      }

      return { allowed: true, user: isOwner ? { ...user, role_name: 'owner' } : user };
    },
  };
}
