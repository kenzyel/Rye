const DEFAULT_ROLES = [
  { name: 'owner', description: 'Pemilik utama bot dengan kendali penuh', priority: 100 },
  { name: 'admin', description: 'Pengelola pengguna, grup, dan moderasi', priority: 80 },
  { name: 'premium', description: 'Pengguna dengan akses fitur premium', priority: 50 },
  { name: 'member', description: 'Pengguna umum terdaftar', priority: 10 },
  { name: 'guest', description: 'Pengguna belum terdaftar (tanpa akses fitur)', priority: 1 },
  { name: 'banned', description: 'Pengguna yang dibatasi/diblokir', priority: 0 },
];

const DEFAULT_PERMISSIONS = [
  { name: 'bot.mode', description: 'Mengubah mode operasional bot' },
  { name: 'bot.eval', description: 'Menjalankan perintah sistem/owner tingkat lanjut' },
  { name: 'user.manage', description: 'Mengelola role, ban, dan premium pengguna' },
  { name: 'group.manage', description: 'Mengelola pengaturan dan anggota grup' },
  { name: 'group.moderate', description: 'Menjalankan moderasi grup (warn, kick, anti-link)' },
  { name: 'ai.chat', description: 'Menggunakan fitur AI percakapan' },
  { name: 'ai.config', description: 'Mengubah konfigurasi provider/model AI' },
  { name: 'memory.manage', description: 'Mengelola memori pribadi/grup' },
  { name: 'media.use', description: 'Menggunakan fitur stiker, audio, video, gambar' },
  { name: 'game.play', description: 'Bermain game dan RPG' },
  { name: 'tools.use', description: 'Menggunakan tools dan utilitas umum' },
];

const ROLE_PERMISSION_MAP = {
  owner: DEFAULT_PERMISSIONS.map((p) => p.name),
  admin: [
    'user.manage',
    'group.manage',
    'group.moderate',
    'ai.chat',
    'memory.manage',
    'media.use',
    'game.play',
    'tools.use',
  ],
  premium: ['ai.chat', 'memory.manage', 'media.use', 'game.play', 'tools.use'],
  member: ['ai.chat', 'memory.manage', 'media.use', 'game.play', 'tools.use'],
  guest: [],
  banned: [],
};

/**
 * Seed baseline roles, permissions, role_permissions, and owner accounts idempotently.
 * @param {import('node:sqlite').DatabaseSync} db
 * @param {object} [options]
 * @param {string[]} [options.ownerNumbers]
 * @param {object} [options.logger]
 */
export function seedDefaults(db, options = {}) {
  const insertRole = db.prepare(
    'INSERT OR IGNORE INTO roles (name, description, priority) VALUES (?, ?, ?)'
  );
  for (const role of DEFAULT_ROLES) {
    insertRole.run(role.name, role.description, role.priority);
  }

  const insertPerm = db.prepare(
    'INSERT OR IGNORE INTO permissions (name, description) VALUES (?, ?)'
  );
  for (const perm of DEFAULT_PERMISSIONS) {
    insertPerm.run(perm.name, perm.description);
  }

  const getRoleId = db.prepare('SELECT id FROM roles WHERE name = ?');
  const getPermId = db.prepare('SELECT id FROM permissions WHERE name = ?');
  const insertRolePerm = db.prepare(
    'INSERT OR IGNORE INTO role_permissions (role_id, permission_id) VALUES (?, ?)'
  );

  for (const [roleName, permNames] of Object.entries(ROLE_PERMISSION_MAP)) {
    const roleRow = getRoleId.get(roleName);
    if (!roleRow) continue;
    for (const permName of permNames) {
      const permRow = getPermId.get(permName);
      if (permRow) {
        insertRolePerm.run(roleRow.id, permRow.id);
      }
    }
  }

  const ownerRole = getRoleId.get('owner');
  if (ownerRole && Array.isArray(options.ownerNumbers)) {
    const upsertOwner = db.prepare(`
      INSERT INTO users (jid, phone, name, role_id)
      VALUES (?, ?, 'Owner', ?)
      ON CONFLICT(jid) DO UPDATE SET role_id = excluded.role_id, updated_at = datetime('now')
    `);

    for (const rawNum of options.ownerNumbers) {
      if (String(rawNum).toLowerCase().includes('x')) continue;
      const phone = String(rawNum).replace(/\D/g, '');
      if (phone.length < 8) continue;
      upsertOwner.run(`${phone}@s.whatsapp.net`, phone, ownerRole.id);
    }
  }

  options.logger?.debug('Seeder default selesai dijalankan.');
}
