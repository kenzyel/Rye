/**
 * Enforce that a command is executed inside a group chat.
 * @param {object} msg
 * @returns {{ allowed: boolean, reason?: string }}
 */
export function requireGroup(msg) {
  if (msg?.isGroup) return { allowed: true };
  return {
    allowed: false,
    reason: 'Perintah ini hanya dapat digunakan di dalam grup.',
  };
}

/**
 * Enforce that a command is executed inside a private chat.
 * @param {object} msg
 * @returns {{ allowed: boolean, reason?: string }}
 */
export function requirePrivate(msg) {
  if (msg && !msg.isGroup) return { allowed: true };
  return {
    allowed: false,
    reason: 'Perintah ini hanya dapat digunakan di chat pribadi.',
  };
}
