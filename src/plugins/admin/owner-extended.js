import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { cleanTempDir } from '../../utils/temp-cleaner.js';

function phoneToJid(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  return digits ? `${digits}@s.whatsapp.net` : null;
}

export const plugins = [
  {
    name: 'addprem',
    aliases: ['addpremium'],
    category: 'owner',
    permission: 'user.manage',
    description: 'Berikan status Premium kepada pengguna',
    async execute({ args, reply, permissionService }) {
      const jid = phoneToJid(args[0]);
      if (!jid) {
        await reply('Format: .addprem <nomor>');
        return;
      }
      const updated = permissionService.setUserRole(jid, 'premium');
      await reply(`Pengguna ${updated.phone} sekarang berstatus *premium*.`);
    },
  },
  {
    name: 'delprem',
    aliases: ['delpremium', 'cabutprem'],
    category: 'owner',
    permission: 'user.manage',
    description: 'Cabut status Premium pengguna',
    async execute({ args, reply, permissionService }) {
      const jid = phoneToJid(args[0]);
      if (!jid) {
        await reply('Format: .delprem <nomor>');
        return;
      }
      const updated = permissionService.setUserRole(jid, 'member');
      await reply(`Status premium ${updated.phone} dicabut (kembali ke *member*).`);
    },
  },
  {
    name: 'listprem',
    aliases: ['listpremium'],
    category: 'owner',
    permission: 'user.manage',
    description: 'Lihat daftar pengguna Premium',
    async execute({ reply, permissionService }) {
      const rows = permissionService.users.listByRole('premium');
      if (rows.length === 0) {
        await reply('Belum ada pengguna Premium.');
        return;
      }
      await reply(`*Pengguna Premium (${rows.length}):*\n${rows.map((r) => `- ${r.phone} (${r.name || '-'})`).join('\n')}`);
    },
  },
  {
    name: 'listban',
    aliases: ['banlist', 'listbanned'],
    category: 'owner',
    permission: 'user.manage',
    description: 'Lihat daftar pengguna yang diblokir',
    async execute({ reply, db }) {
      const rows = db
        .prepare(
          `SELECT u.phone, b.reason FROM banned_users b JOIN users u ON u.id = b.user_id ORDER BY b.id DESC`
        )
        .all();
      if (rows.length === 0) {
        await reply('Tidak ada pengguna yang diblokir.');
        return;
      }
      await reply(`*Daftar Banned (${rows.length}):*\n${rows.map((r) => `- ${r.phone}: ${r.reason}`).join('\n')}`);
    },
  },
  {
    name: 'listgc',
    aliases: ['grouplist', 'listgrup'],
    category: 'owner',
    permission: 'group.manage',
    description: 'Lihat daftar grup yang tercatat di database',
    async execute({ reply, db }) {
      const rows = db.prepare('SELECT jid, name FROM groups ORDER BY id DESC LIMIT 30').all();
      if (rows.length === 0) {
        await reply('Belum ada grup yang tercatat.');
        return;
      }
      await reply(`*Grup Tercatat (${rows.length}):*\n${rows.map((r) => `- ${r.name || 'Grup'} (\`${r.jid}\`)`).join('\n')}`);
    },
  },
  {
    name: 'cleartemp',
    aliases: ['clearsampah', 'deltemp'],
    category: 'owner',
    role: 'owner',
    description: 'Bersihkan seluruh file sementara di storage/temp',
    async execute({ reply, config }) {
      const tempDir = path.join(config.rootDir, 'storage', 'temp');
      const count = cleanTempDir(tempDir, 0);
      await reply(`Berhasil membersihkan ${count} file sementara.`);
    },
  },
  {
    name: 'backupdb',
    aliases: ['backup'],
    category: 'owner',
    role: 'owner',
    description: 'Buat backup database SQLite sekarang',
    async execute({ reply, config }) {
      const dbPath = config.database.path;
      const backupDir = path.join(path.dirname(dbPath), 'backups');
      fs.mkdirSync(backupDir, { recursive: true });
      const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      const outPath = path.join(backupDir, `rye-backup-${stamp}.sqlite`);
      const tempDb = new DatabaseSync(dbPath);
      try {
        tempDb.exec(`VACUUM INTO '${outPath.replace(/'/g, "''")}'`);
      } finally {
        tempDb.close();
      }
      await reply(`Backup SQLite dibuat:\n\`${path.basename(outPath)}\``);
    },
  },
  {
    name: 'addcoin',
    aliases: ['addkoin', 'addmoney', 'givekoin'],
    category: 'owner',
    role: 'owner',
    description: 'Tambahkan saldo koin ke pengguna (.addcoin <nomor> <jumlah>)',
    async execute({ args, reply, permissionService, profileRepo }) {
      const jid = phoneToJid(args[0]);
      const amount = Number.parseInt(args[1], 10);
      if (!jid || Number.isNaN(amount)) {
        await reply('Format: .addcoin <nomor> <jumlah>');
        return;
      }
      const target = permissionService.ensureUser({ jid });
      const p = profileRepo.addStats(target.id, { balance: amount });
      await reply(`Saldo ${target.phone} diperbarui. Saldo sekarang: *${p.balance}*.`);
    },
  },
  {
    name: 'broadcast',
    aliases: ['bc', 'bcgc', 'jpm'],
    category: 'broadcast',
    role: 'owner',
    description: 'Kirim pesan broadcast ke semua grup yang tercatat (dengan jeda aman)',
    async execute({ rawArgs, reply, db, whatsapp }) {
      if (!rawArgs) {
        await reply('Format: .broadcast <pesan pengumuman>');
        return;
      }
      const groups = db.prepare('SELECT jid FROM groups').all();
      if (groups.length === 0) {
        await reply('Belum ada grup tujuan di database.');
        return;
      }
      let sent = 0;
      for (const g of groups) {
        if (whatsapp) {
          await whatsapp.sendMessage(g.jid, { text: `*BROADCAST*\n\n${rawArgs}` }).catch(() => {});
          await new Promise((r) => setTimeout(r, 1200));
        }
        sent += 1;
      }
      await reply(`Broadcast selesai dikirim ke ${sent} grup.`);
    },
  },
];
