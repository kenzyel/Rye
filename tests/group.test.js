import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { createLogger } from '../src/utils/logger.js';
import { DatabaseManager } from '../src/database/connection.js';
import { PermissionService } from '../src/services/user/permission-service.js';
import { GroupService } from '../src/services/group/group-service.js';

function setupGroupEnv() {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rye-grp-'));
  const logger = createLogger({ level: 'error', logDir: tempDir, context: 'GRPTEST' });
  const dbManager = new DatabaseManager({
    dbPath: ':memory:',
    logger,
    ownerNumbers: ['628111'],
  });
  const db = dbManager.init();
  const permissionService = new PermissionService({ db, ownerNumbers: ['628111'] });
  const groupService = new GroupService({ db, permissionService });
  return { tempDir, dbManager, permissionService, groupService };
}

test('GroupService isolates settings per group and formats welcome/goodbye', () => {
  const { tempDir, dbManager, groupService } = setupGroupEnv();
  try {
    const g1 = '120363111@g.us';
    const g2 = '120363222@g.us';

    groupService.setSetting(g1, 'welcome', 'true');
    groupService.setSetting(g1, 'welcome_text', 'Hai {user}, selamat datang di {group}!');

    assert.equal(groupService.isEnabled(g1, 'welcome'), true);
    assert.equal(groupService.isEnabled(g2, 'welcome'), false);

    const greeting = groupService.buildParticipantGreeting(
      { id: g1, action: 'add', participants: ['628999@s.whatsapp.net'] },
      'Komunitas RYE'
    );
    assert.equal(greeting.text, 'Hai @628999, selamat datang di Komunitas RYE!');
    assert.deepEqual(greeting.mentions, ['628999@s.whatsapp.net']);

    assert.equal(
      groupService.buildParticipantGreeting(
        { id: g2, action: 'add', participants: ['628999@s.whatsapp.net'] },
        'Grup 2'
      ),
      null
    );
  } finally {
    dbManager.stop();
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test('GroupService enforces antilink, antitoxic, antispam, warnings, and exemptions', () => {
  const { tempDir, dbManager, groupService } = setupGroupEnv();
  try {
    const g1 = '120363111@g.us';
    groupService.setSetting(g1, 'antilink', 'true');
    groupService.setSetting(g1, 'antitoxic', 'true');
    groupService.setSetting(g1, 'antispam', 'true');
    groupService.setSetting(g1, 'max_warnings', '2');

    const memberMsg = {
      chatId: g1,
      senderJid: '628555@s.whatsapp.net',
      isGroup: true,
      fromMe: false,
      pushName: 'Member',
      text: 'Cek https://example.com',
    };

    // Warning 1: antilink
    const w1 = groupService.evaluateModeration({ msg: memberMsg });
    assert.equal(w1.violated, true);
    assert.equal(w1.rule, 'anti-link');
    assert.equal(w1.warningCount, 1);
    assert.equal(w1.shouldKick, false);

    // Warning 2: antitoxic -> reaches maxWarnings (2) -> shouldKick
    const w2 = groupService.evaluateModeration({
      msg: { ...memberMsg, text: 'dasar tolol' },
    });
    assert.equal(w2.violated, true);
    assert.equal(w2.rule, 'anti-toxic');
    assert.equal(w2.warningCount, 2);
    assert.equal(w2.shouldKick, true);

    // Owner/exempt users bypass moderation
    const ownerRes = groupService.evaluateModeration({
      msg: { ...memberMsg, senderJid: '628111@s.whatsapp.net' },
    });
    assert.equal(ownerRes.violated, false);
  } finally {
    dbManager.stop();
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});
