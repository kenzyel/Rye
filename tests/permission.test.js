import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { createLogger } from '../src/utils/logger.js';
import { DatabaseManager } from '../src/database/connection.js';
import { PermissionService } from '../src/services/user/permission-service.js';
import { checkModeAccess, createPermissionMiddleware } from '../src/middleware/permission.js';
import { requireGroup, requirePrivate } from '../src/middleware/group-only.js';
import { CooldownManager } from '../src/middleware/cooldown.js';

function setupPermissionEnv() {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rye-perm-'));
  const logger = createLogger({ level: 'error', logDir: tempDir, context: 'PERMTEST' });
  const dbManager = new DatabaseManager({
    dbPath: ':memory:',
    logger,
    ownerNumbers: ['628111000111'],
  });
  const db = dbManager.init();
  const permissionService = new PermissionService({
    db,
    ownerNumbers: ['628111000111'],
  });
  return { tempDir, dbManager, permissionService };
}

test('PermissionService resolves owner, roles, granular overrides, and bans', () => {
  const { tempDir, dbManager, permissionService } = setupPermissionEnv();
  try {
    const ownerJid = '628111000111@s.whatsapp.net';
    const adminJid = '628222000222@s.whatsapp.net';
    const memberJid = '628333000333@s.whatsapp.net';

    const owner = permissionService.ensureUser({ jid: ownerJid, name: 'Bos' });
    assert.equal(owner.role_name, 'owner');
    assert.equal(permissionService.hasPermission(ownerJid, 'bot.eval'), true);

    permissionService.setUserRole(adminJid, 'admin');
    assert.equal(permissionService.hasPermission(adminJid, 'group.manage'), true);
    assert.equal(permissionService.hasPermission(adminJid, 'ai.config'), false);

    // Granular deny on admin & granular allow on member
    permissionService.setUserPermission(adminJid, 'group.manage', false);
    assert.equal(permissionService.hasPermission(adminJid, 'group.manage'), false);
    permissionService.revokeUserPermission(adminJid, 'group.manage');
    assert.equal(permissionService.hasPermission(adminJid, 'group.manage'), true);

    permissionService.ensureUser({ jid: memberJid, name: 'Anggota' });
    assert.equal(permissionService.hasPermission(memberJid, 'group.manage'), false);
    permissionService.setUserPermission(memberJid, 'group.manage', true);
    assert.equal(permissionService.hasPermission(memberJid, 'group.manage'), true);

    // Ban blocks member permissions
    permissionService.banUser(memberJid, { reason: 'spam', bannedBy: ownerJid });
    assert.equal(permissionService.isBanned(memberJid), true);
    assert.equal(permissionService.hasPermission(memberJid, 'ai.chat'), false);

    permissionService.unbanUser(memberJid);
    assert.equal(permissionService.isBanned(memberJid), false);
    assert.equal(permissionService.hasPermission(memberJid, 'ai.chat'), true);
  } finally {
    dbManager.stop();
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test('Permission middleware enforces bot modes, roles, and permissions', () => {
  const { tempDir, dbManager, permissionService } = setupPermissionEnv();
  try {
    let mode = 'public';
    const middleware = createPermissionMiddleware({
      permissionService,
      getMode: () => mode,
    });

    const ownerMsg = { senderJid: '628111000111@s.whatsapp.net', isGroup: false, pushName: 'Owner' };
    const memberMsg = { senderJid: '628444000444@s.whatsapp.net', isGroup: false, pushName: 'User' };

    assert.equal(middleware.authorize({ msg: memberMsg, requiredPermission: 'ai.chat' }).allowed, true);
    assert.equal(middleware.authorize({ msg: memberMsg, requiredRole: 'admin' }).allowed, false);

    mode = 'self';
    assert.equal(middleware.authorize({ msg: memberMsg }).allowed, false);
    assert.equal(middleware.authorize({ msg: ownerMsg }).allowed, true);

    mode = 'group_only';
    assert.equal(middleware.authorize({ msg: memberMsg }).allowed, false);
    assert.equal(middleware.authorize({ msg: { ...memberMsg, isGroup: true } }).allowed, true);

    assert.equal(checkModeAccess({ mode: 'silent', isGroup: false, isOwner: true }).silent, true);
    assert.equal(checkModeAccess({ mode: 'ai_only', isGroup: false, isOwner: false, isAiCommand: true }).allowed, true);
    assert.equal(checkModeAccess({ mode: 'maintenance', isGroup: false, isOwner: false }).allowed, false);
  } finally {
    dbManager.stop();
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test('group-only and CooldownManager work as expected', () => {
  assert.equal(requireGroup({ isGroup: true }).allowed, true);
  assert.equal(requireGroup({ isGroup: false }).allowed, false);
  assert.equal(requirePrivate({ isGroup: false }).allowed, true);
  assert.equal(requirePrivate({ isGroup: true }).allowed, false);

  const cd = new CooldownManager();
  assert.equal(cd.consume('user1:ping', 5000, 1000).allowed, true);
  const blocked = cd.consume('user1:ping', 5000, 2000);
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.remainingMs, 4000);
  assert.equal(cd.consume('user1:ping', 5000, 6000).allowed, true);
});
