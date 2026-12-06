function toJid(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  return digits ? `${digits}@s.whatsapp.net` : null;
}

export const plugins = [
  {
    name: 'promote',
    category: 'group',
    permission: 'group.manage',
    scope: 'group',
    description: 'Jadikan anggota sebagai admin grup (.promote <nomor>)',
    async execute({ args, msg, reply, whatsapp }) {
      const target = toJid(args[0]);
      if (!target) {
        await reply('Format: .promote <nomor>');
        return;
      }
      await whatsapp?.groupParticipantsUpdate(msg.chatId, [target], 'promote');
      await reply(`@${target.split('@')[0]} dijadikan admin grup.`);
    },
  },
  {
    name: 'demote',
    category: 'group',
    permission: 'group.manage',
    scope: 'group',
    description: 'Turunkan admin grup menjadi anggota biasa (.demote <nomor>)',
    async execute({ args, msg, reply, whatsapp }) {
      const target = toJid(args[0]);
      if (!target) {
        await reply('Format: .demote <nomor>');
        return;
      }
      await whatsapp?.groupParticipantsUpdate(msg.chatId, [target], 'demote');
      await reply(`@${target.split('@')[0]} diturunkan dari admin grup.`);
    },
  },
  {
    name: 'kick',
    category: 'group',
    permission: 'group.moderate',
    scope: 'group',
    description: 'Keluarkan anggota dari grup (.kick <nomor>)',
    async execute({ args, msg, reply, whatsapp }) {
      const target = toJid(args[0]);
      if (!target) {
        await reply('Format: .kick <nomor>');
        return;
      }
      await whatsapp?.groupParticipantsUpdate(msg.chatId, [target], 'remove');
      await reply(`Anggota ${args[0]} telah dikeluarkan dari grup.`);
    },
  },
  {
    name: 'warn',
    category: 'group',
    permission: 'group.moderate',
    scope: 'group',
    description: 'Berikan peringatan manual ke anggota grup (.warn <nomor> [alasan])',
    async execute({ args, msg, reply, permissionService, groupService }) {
      const targetJid = toJid(args[0]);
      if (!targetJid) {
        await reply('Format: .warn <nomor> [alasan]');
        return;
      }
      const target = permissionService.ensureUser({ jid: targetJid });
      const reason = args.slice(1).join(' ') || 'Pelanggaran aturan grup';
      const total = groupService.repo.addWarning({
        groupJid: msg.chatId,
        userId: target.id,
        reason,
        issuedBy: msg.senderJid,
      });
      await reply(`Peringatan diberikan ke ${target.phone} (total: ${total}). Alasan: ${reason}`);
    },
  },
  {
    name: 'resetwarn',
    category: 'group',
    permission: 'group.moderate',
    scope: 'group',
    description: 'Hapus catatan warning anggota di grup (.resetwarn <nomor>)',
    async execute({ args, msg, reply, permissionService, groupService }) {
      const targetJid = toJid(args[0]);
      if (!targetJid) {
        await reply('Format: .resetwarn <nomor>');
        return;
      }
      const target = permissionService.ensureUser({ jid: targetJid });
      const removed = groupService.repo.resetWarnings(msg.chatId, target.id);
      await reply(`${removed} warning untuk ${target.phone} telah dihapus.`);
    },
  },
  {
    name: 'mulaiabsen',
    aliases: ['absen', 'openabsen', 'startabsen'],
    category: 'group',
    permission: 'group.manage',
    scope: 'group',
    description: 'Mulai sesi absensi grup (.mulaiabsen [topik])',
    async execute({ rawArgs, msg, reply, db }) {
      const topic = rawArgs || 'Absensi Harian';
      db.prepare(
        `INSERT INTO group_attendance (group_jid, topic, attendees_json, is_open, created_by, updated_at)
         VALUES (?, ?, '[]', 1, ?, datetime('now'))
         ON CONFLICT(group_jid) DO UPDATE SET
           topic = excluded.topic, attendees_json = '[]', is_open = 1, created_by = excluded.created_by, updated_at = datetime('now')`
      ).run(msg.chatId, topic, msg.senderJid);
      await reply(`*Absensi Dibuka:* ${topic}\nKetik \`.hadir\` untuk mencatat kehadiran.`);
    },
  },
  {
    name: 'hadir',
    aliases: ['presensi'],
    category: 'group',
    scope: 'group',
    description: 'Catat kehadiran pada sesi absensi grup',
    async execute({ msg, reply, db }) {
      const row = db
        .prepare('SELECT * FROM group_attendance WHERE group_jid = ? AND is_open = 1')
        .get(msg.chatId);
      if (!row) {
        await reply('Belum ada sesi absensi aktif. Admin dapat membuka dengan `.mulaiabsen`.');
        return;
      }
      const list = JSON.parse(row.attendees_json || '[]');
      const label = msg.pushName || msg.senderJid.split('@')[0];
      if (!list.some((x) => x.jid === msg.senderJid)) {
        list.push({ jid: msg.senderJid, name: label });
        db.prepare("UPDATE group_attendance SET attendees_json = ?, updated_at = datetime('now') WHERE group_jid = ?").run(
          JSON.stringify(list),
          msg.chatId
        );
      }
      await reply(`Kehadiran *${label}* tercatat! Total hadir: ${list.length}.`);
    },
  },
  {
    name: 'cekabsen',
    aliases: ['listabsen', 'daftarabsen'],
    category: 'group',
    scope: 'group',
    description: 'Lihat daftar hadir sesi absensi grup',
    async execute({ msg, reply, db }) {
      const row = db.prepare('SELECT * FROM group_attendance WHERE group_jid = ?').get(msg.chatId);
      if (!row) {
        await reply('Belum ada data absensi di grup ini.');
        return;
      }
      const list = JSON.parse(row.attendees_json || '[]');
      const body = list.length ? list.map((x, i) => `${i + 1}. ${x.name}`).join('\n') : '(Belum ada)';
      await reply(`*Absensi: ${row.topic}* (${row.is_open ? 'Dibuka' : 'Ditutup'})\n${body}`);
    },
  },
  {
    name: 'tutupabsen',
    aliases: ['closeabsen'],
    category: 'group',
    permission: 'group.manage',
    scope: 'group',
    description: 'Tutup sesi absensi grup',
    async execute({ msg, reply, db }) {
      db.prepare("UPDATE group_attendance SET is_open = 0, updated_at = datetime('now') WHERE group_jid = ?").run(
        msg.chatId
      );
      await reply('Sesi absensi grup telah ditutup.');
    },
  },
  {
    name: 'addnote',
    category: 'group',
    permission: 'group.manage',
    scope: 'group',
    description: 'Simpan catatan grup (.addnote judul | isi)',
    async execute({ rawArgs, msg, reply, db }) {
      const [titleRaw, ...rest] = String(rawArgs || '').split('|');
      const title = titleRaw?.trim().toLowerCase();
      const content = rest.join('|').trim();
      if (!title || !content) {
        await reply('Format: .addnote judul | isi catatan');
        return;
      }
      db.prepare(
        `INSERT INTO group_notes (group_jid, title, content, created_by, updated_at)
         VALUES (?, ?, ?, ?, datetime('now'))
         ON CONFLICT(group_jid, title) DO UPDATE SET content = excluded.content, updated_at = datetime('now')`
      ).run(msg.chatId, title, content, msg.senderJid);
      await reply(`Catatan grup *${title}* disimpan.`);
    },
  },
  {
    name: 'getnote',
    category: 'group',
    scope: 'group',
    description: 'Baca catatan grup berdasarkan judul (.getnote <judul>)',
    async execute({ rawArgs, msg, reply, db }) {
      const title = rawArgs?.trim().toLowerCase();
      if (!title) {
        await reply('Format: .getnote <judul>');
        return;
      }
      const row = db
        .prepare('SELECT title, content FROM group_notes WHERE group_jid = ? AND title = ?')
        .get(msg.chatId, title);
      if (!row) {
        await reply(`Catatan '${title}' tidak ditemukan.`);
        return;
      }
      await reply(`*Catatan: ${row.title}*\n\n${row.content}`);
    },
  },
  {
    name: 'listnote',
    category: 'group',
    scope: 'group',
    description: 'Daftar semua judul catatan di grup ini',
    async execute({ msg, reply, db }) {
      const rows = db
        .prepare('SELECT title FROM group_notes WHERE group_jid = ? ORDER BY title ASC')
        .all(msg.chatId);
      if (rows.length === 0) {
        await reply('Belum ada catatan di grup ini.');
        return;
      }
      await reply(`*Daftar Catatan Grup*\n${rows.map((r) => `- ${r.title}`).join('\n')}`);
    },
  },
  {
    name: 'delnote',
    category: 'group',
    permission: 'group.manage',
    scope: 'group',
    description: 'Hapus catatan grup (.delnote <judul>)',
    async execute({ rawArgs, msg, reply, db }) {
      const title = rawArgs?.trim().toLowerCase();
      if (!title) {
        await reply('Format: .delnote <judul>');
        return;
      }
      const info = db
        .prepare('DELETE FROM group_notes WHERE group_jid = ? AND title = ?')
        .run(msg.chatId, title);
      await reply(info.changes ? `Catatan '${title}' dihapus.` : `Catatan '${title}' tidak ditemukan.`);
    },
  },
];
