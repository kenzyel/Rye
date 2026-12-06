const TOGGLE_FLAGS = [
  { name: 'adminonly', aliases: ['onlyadmingc'], key: 'admin_only', desc: 'Batasi perintah bot di grup hanya untuk admin' },
  { name: 'antidelete', aliases: ['antihapus'], key: 'anti_delete', desc: 'Aktif/nonaktifkan pantauan pesan dihapus di grup' },
  { name: 'antidoc', aliases: ['nodoc'], key: 'anti_doc', desc: 'Aktif/nonaktifkan filter dokumen di grup' },
  { name: 'antimedia', aliases: ['nomedia'], key: 'anti_media', desc: 'Aktif/nonaktifkan filter media di grup' },
  { name: 'antisticker', aliases: ['nosticker'], key: 'anti_sticker', desc: 'Aktif/nonaktifkan filter stiker di grup' },
  { name: 'antivirtex', key: 'anti_virtex', desc: 'Aktif/nonaktifkan proteksi pesan teks super panjang' },
  { name: 'antitagall', key: 'anti_tagall', desc: 'Aktif/nonaktifkan pembatasan mention massal' },
  { name: 'autosticker', aliases: ['autostiker'], key: 'auto_sticker', desc: 'Aktif/nonaktifkan mode auto-sticker grup' },
  { name: 'autoreply', key: 'auto_reply', desc: 'Aktif/nonaktifkan balasan otomatis grup' },
  { name: 'autoclose', key: 'auto_close', desc: 'Aktif/nonaktifkan jadwal tutup grup otomatis' },
  { name: 'botmute', aliases: ['mutebot'], key: 'bot_muted', desc: 'Bisukan respon bot di grup ini' },
  { name: 'slowmode', key: 'slow_mode', desc: 'Aktif/nonaktifkan mode slowmode grup' },
  { name: 'togglegame', key: 'game_enabled', desc: 'Aktif/nonaktifkan fitur game di grup' },
  { name: 'togglerpg', key: 'rpg_enabled', desc: 'Aktif/nonaktifkan fitur RPG di grup' },
  { name: 'antijudi', aliases: ['nojudi'], key: 'anti_judi', desc: 'Aktif/nonaktifkan filter kata promosi judi online' },
];

export const plugins = [
  ...TOGGLE_FLAGS.map((f) => ({
    name: f.name,
    aliases: f.aliases || [],
    category: 'group',
    groupOnly: true,
    permission: 'group.manage',
    description: `${f.desc} (.${f.name} on|off)`,
    async execute({ args, msg, reply, settingsRepo }) {
      const mode = (args[0] || '').toLowerCase();
      const storeKey = `gc:${msg.chatId}:${f.key}`;
      if (!['on', 'off'].includes(mode)) {
        const cur = settingsRepo.get(storeKey, 'off');
        return reply(`Status *${f.name}*: *${cur.toUpperCase()}*\nGunakan: \`.${f.name} on\` atau \`.${f.name} off\``);
      }
      settingsRepo.set(storeKey, mode);
      await reply(`✅ Pengaturan grup *${f.name}* sekarang: *${mode.toUpperCase()}*`);
    },
  })),
  {
    name: 'adminlist',
    aliases: ['listadmin', 'admins'],
    category: 'group',
    groupOnly: true,
    description: 'Tampilkan daftar semua admin grup',
    async execute({ msg, reply, whatsapp }) {
      const meta = await whatsapp.sock.groupMetadata(msg.chatId);
      const admins = meta.participants.filter((p) => p.admin);
      await reply(`👑 *Admin Grup (${admins.length})*\n${admins.map((a, i) => `${i + 1}. @${a.id.split('@')[0]}`).join('\n')}`);
    },
  },
  {
    name: 'cekidgc',
    aliases: ['idgc', 'groupid'],
    category: 'group',
    groupOnly: true,
    description: 'Tampilkan JID unik grup ini',
    async execute({ msg, reply }) {
      await reply(`🆔 *ID Grup:* \`${msg.chatId}\``);
    },
  },
  {
    name: 'cekmember',
    aliases: ['listmember', 'members'],
    category: 'group',
    groupOnly: true,
    description: 'Tampilkan jumlah & ringkasan anggota grup',
    async execute({ msg, reply, whatsapp }) {
      const meta = await whatsapp.sock.groupMetadata(msg.chatId);
      const admins = meta.participants.filter((p) => p.admin).length;
      await reply(`👥 *Anggota ${meta.subject}*\n• Total: *${meta.participants.length}*\n• Admin: *${admins}*\n• Member biasa: *${meta.participants.length - admins}*`);
    },
  },
  {
    name: 'cekonline',
    aliases: ['whosonline'],
    category: 'group',
    groupOnly: true,
    description: 'Cek anggota yang baru aktif mengirim pesan di grup',
    async execute({ msg, reply, db }) {
      const rows = db.prepare('SELECT DISTINCT user_id FROM messages WHERE chat_id = ? ORDER BY id DESC LIMIT 10').all(msg.chatId);
      await reply(`🟢 *Aktif Baru-baru Ini (${rows.length})*\n${rows.map((r, i) => `${i + 1}. ${r.user_id}`).join('\n') || 'Belum ada aktivitas tercatat.'}`);
    },
  },
  {
    name: 'cekwarn',
    aliases: ['listwarn'],
    category: 'group',
    groupOnly: true,
    description: 'Lihat catatan peringatan (warning) anggota grup',
    async execute({ msg, reply, db }) {
      const rows = db.prepare('SELECT user_id, COUNT(*) AS cnt FROM group_warnings WHERE group_id = ? GROUP BY user_id ORDER BY cnt DESC LIMIT 15').all(msg.chatId);
      await reply(`⚠️ *Daftar Warning Grup*\n${rows.map((r, i) => `${i + 1}. ${r.user_id} — *${r.cnt}x*`).join('\n') || 'Bersih! Tidak ada warning.'}`);
    },
  },
  {
    name: 'groupinfo',
    aliases: ['groupstats', 'statgrup'],
    category: 'group',
    groupOnly: true,
    description: 'Statistik lengkap grup (anggota, pesan, perintah)',
    async execute({ msg, reply, whatsapp, db }) {
      const meta = await whatsapp.sock.groupMetadata(msg.chatId);
      const msgs = db.prepare('SELECT COUNT(*) AS cnt FROM messages WHERE chat_id = ?').get(msg.chatId)?.cnt || 0;
      await reply(`📊 *Statistik Grup*\n• Nama: *${meta.subject}*\n• Anggota: *${meta.participants.length}*\n• Pesan tercatat: *${msgs}*`);
    },
  },
  {
    name: 'topaktif',
    aliases: ['topchat', 'topmember'],
    category: 'group',
    groupOnly: true,
    description: 'Tampilkan 10 anggota paling aktif di grup',
    async execute({ msg, reply, db }) {
      const rows = db.prepare('SELECT user_id, COUNT(*) AS cnt FROM messages WHERE chat_id = ? GROUP BY user_id ORDER BY cnt DESC LIMIT 10').all(msg.chatId);
      await reply(`🔥 *Top Aktif Grup*\n${rows.map((r, i) => `${i + 1}. ${r.user_id} (${r.cnt} pesan)`).join('\n') || 'Belum ada data.'}`);
    },
  },
  {
    name: 'sider',
    aliases: ['ceksider'],
    category: 'group',
    groupOnly: true,
    description: 'Cek anggota yang belum tercatat berbicara di grup',
    async execute({ msg, reply, whatsapp, db }) {
      const meta = await whatsapp.sock.groupMetadata(msg.chatId);
      const active = new Set(db.prepare('SELECT DISTINCT user_id FROM messages WHERE chat_id = ?').all(msg.chatId).map((r) => r.user_id));
      const quiet = meta.participants.filter((p) => !active.has(p.id));
      await reply(`👀 *Info Sider*\nTotal anggota: ${meta.participants.length}\nAktif tercatat: ${active.size}\nBelum tercatat bicara: *${quiet.length}*`);
    },
  },
  {
    name: 'tagadmin',
    category: 'group',
    groupOnly: true,
    description: 'Mention semua admin grup',
    async execute({ rawArgs, msg, whatsapp }) {
      const meta = await whatsapp.sock.groupMetadata(msg.chatId);
      const admins = meta.participants.filter((p) => p.admin).map((p) => p.id);
      const text = `${rawArgs || 'Panggilan untuk Admin Grup:'}\n${admins.map((id) => `@${id.split('@')[0]}`).join(' ')}`;
      await whatsapp.sendMessage(msg.chatId, { text, mentions: admins }, { quoted: msg.raw });
    },
  },
  {
    name: 'randomtag',
    aliases: ['acakmember'],
    category: 'group',
    groupOnly: true,
    description: 'Pilih dan mention 1 anggota grup secara acak',
    async execute({ rawArgs, msg, whatsapp }) {
      const meta = await whatsapp.sock.groupMetadata(msg.chatId);
      const pick = meta.participants[Math.floor(Math.random() * meta.participants.length)];
      await whatsapp.sendMessage(
        msg.chatId,
        { text: `🎯 ${rawArgs || 'Member terpilih secara acak'}: @${pick.id.split('@')[0]}`, mentions: [pick.id] },
        { quoted: msg.raw }
      );
    },
  },
  {
    name: 'addlist',
    category: 'group',
    groupOnly: true,
    permission: 'group.manage',
    description: 'Tambah item daftar grup (.addlist judul|isi)',
    async execute({ rawArgs, msg, reply, db }) {
      const [key, ...rest] = rawArgs.split('|');
      const val = rest.join('|').trim();
      if (!key || !val) return reply('Gunakan: `.addlist judul|isi lengkap`');
      db.prepare('INSERT INTO group_notes (group_id, title, content, created_by) VALUES (?, ?, ?, ?) ON CONFLICT(group_id, title) DO UPDATE SET content = excluded.content').run(msg.chatId, key.trim().toLowerCase(), val, msg.sender);
      await reply(`✅ List *${key.trim()}* tersimpan.`);
    },
  },
  {
    name: 'dellist',
    category: 'group',
    groupOnly: true,
    permission: 'group.manage',
    description: 'Hapus item daftar grup (.dellist judul)',
    async execute({ rawArgs, msg, reply, db }) {
      if (!rawArgs) return reply('Gunakan: `.dellist judul`');
      const r = db.prepare('DELETE FROM group_notes WHERE group_id = ? AND title = ?').run(msg.chatId, rawArgs.trim().toLowerCase());
      await reply(r.changes ? `🗑️ List *${rawArgs.trim()}* dihapus.` : 'List tidak ditemukan.');
    },
  },
  {
    name: 'list',
    category: 'group',
    groupOnly: true,
    description: 'Tampilkan semua daftar/catatan di grup ini',
    async execute({ msg, reply, db }) {
      const rows = db.prepare('SELECT title FROM group_notes WHERE group_id = ? ORDER BY title ASC').all(msg.chatId);
      await reply(`📋 *Daftar Grup (${rows.length})*\n${rows.map((r, i) => `${i + 1}. ${r.title}`).join('\n') || 'Kosong. Tambah dengan `.addlist judul|isi`.'}`);
    },
  },
  {
    name: 'setintro',
    aliases: ['introset'],
    category: 'group',
    groupOnly: true,
    permission: 'group.manage',
    description: 'Atur format perkenalan grup (.setintro <teks>)',
    async execute({ rawArgs, msg, reply, settingsRepo }) {
      if (!rawArgs) return reply('Gunakan: `.setintro Nama:\nAsal:\nHobi:`');
      settingsRepo.set(`gc:${msg.chatId}:intro`, rawArgs);
      await reply('✅ Format intro grup disimpan!');
    },
  },
  {
    name: 'intro',
    aliases: ['perkenalan'],
    category: 'group',
    groupOnly: true,
    description: 'Tampilkan format perkenalan member baru grup',
    async execute({ msg, reply, settingsRepo }) {
      const txt = settingsRepo.get(`gc:${msg.chatId}:intro`, '*FORMAT INTRO MEMBER BARU*\n• Nama:\n• Asal:\n• Hobi:\nSelamat bergabung! 👋');
      await reply(txt);
    },
  },
  {
    name: 'delintro',
    category: 'group',
    groupOnly: true,
    permission: 'group.manage',
    description: 'Reset format intro grup ke default',
    async execute({ msg, reply, settingsRepo }) {
      settingsRepo.set(`gc:${msg.chatId}:intro`, '');
      await reply('✅ Format intro grup direset.');
    },
  },
  {
    name: 'aturangrup',
    aliases: ['grouprules'],
    category: 'group',
    groupOnly: true,
    description: 'Tampilkan aturan resmi grup ini',
    async execute({ msg, reply, settingsRepo }) {
      const rules = settingsRepo.get(`gc:${msg.chatId}:rules`, '1. Saling menghormati\n2. Dilarang spam/iklan liar\n3. Jaga kenyamanan bersama');
      await reply(`📜 *Aturan Grup*\n${rules}`);
    },
  },
  {
    name: 'pengumuman',
    aliases: ['announce'],
    category: 'group',
    groupOnly: true,
    permission: 'group.manage',
    description: 'Kirim pengumuman penting dengan mention semua anggota (.pengumuman <pesan>)',
    async execute({ rawArgs, msg, reply, whatsapp }) {
      if (!rawArgs) return reply('Gunakan: `.pengumuman <isi pengumuman>`');
      const meta = await whatsapp.sock.groupMetadata(msg.chatId);
      const ids = meta.participants.map((p) => p.id);
      await whatsapp.sendMessage(msg.chatId, { text: `📢 *PENGUMUMAN GRUP*\n\n${rawArgs}`, mentions: ids }, { quoted: msg.raw });
    },
  },
  {
    name: 'arisan',
    aliases: ['undi', 'kocok'],
    category: 'group',
    groupOnly: true,
    description: 'Kocok pemenang arisan/undian dari member grup',
    async execute({ msg, whatsapp }) {
      const meta = await whatsapp.sock.groupMetadata(msg.chatId);
      const win = meta.participants[Math.floor(Math.random() * meta.participants.length)];
      await whatsapp.sendMessage(msg.chatId, { text: `🎉 *HASIL KOCOK ARISAN*\nPemenangnya adalah: @${win.id.split('@')[0]}! 🥳`, mentions: [win.id] }, { quoted: msg.raw });
    },
  },
  {
    name: 'couple',
    aliases: ['pasangan'],
    category: 'group',
    groupOnly: true,
    description: 'Pasangkan 2 member grup secara acak untuk hiburan',
    async execute({ msg, whatsapp }) {
      const meta = await whatsapp.sock.groupMetadata(msg.chatId);
      const list = [...meta.participants];
      if (list.length < 2) return;
      const a = list.splice(Math.floor(Math.random() * list.length), 1)[0];
      const b = list[Math.floor(Math.random() * list.length)];
      await whatsapp.sendMessage(msg.chatId, { text: `💘 *Pasangan Grup Hari Ini*\n@${a.id.split('@')[0]} ❤️ @${b.id.split('@')[0]}`, mentions: [a.id, b.id] }, { quoted: msg.raw });
    },
  },
  {
    name: 'unwarn',
    category: 'group',
    groupOnly: true,
    permission: 'group.manage',
    description: 'Hapus 1 warning terakhir anggota grup (.unwarn @user)',
    async execute({ msg, reply, db }) {
      const target = msg.raw?.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
      if (!target) return reply('Tag anggota dengan `.unwarn @user`.');
      db.prepare('DELETE FROM group_warnings WHERE id = (SELECT id FROM group_warnings WHERE group_id = ? AND user_id = ? ORDER BY id DESC LIMIT 1)').run(msg.chatId, target);
      await reply(`✅ 1 warning untuk @${target.split('@')[0]} dihapus.`);
    },
  },
  {
    name: 'peringatan',
    category: 'group',
    groupOnly: true,
    permission: 'group.manage',
    description: 'Kirim peringatan sopan ke anggota grup (.peringatan <pesan>)',
    async execute({ rawArgs, reply }) {
      await reply(`⚠️ *PERINGATAN ADMIN*\n${rawArgs || 'Harap patuhi aturan grup agar tetap nyaman.'}`);
    },
  },
  {
    name: 'kickme',
    category: 'group',
    groupOnly: true,
    description: 'Keluar dari grup secara sukarela (jika bot adalah admin)',
    async execute({ msg, reply, whatsapp }) {
      try {
        await whatsapp.sock.groupParticipantsUpdate(msg.chatId, [msg.sender], 'remove');
      } catch {
        await reply('Gagal mengeluarkan: pastikan bot adalah admin grup dan kamu bukan pembuat grup.');
      }
    },
  },
  {
    name: 'leavegc',
    aliases: ['out'],
    category: 'group',
    groupOnly: true,
    permission: 'owner.manage',
    description: 'Perintahkan bot keluar dari grup ini (Owner)',
    async execute({ msg, reply, whatsapp }) {
      await reply('Sampai jumpa! RYE pamit keluar dari grup ini. 👋');
      await whatsapp.sock.groupLeave(msg.chatId);
    },
  },
  {
    name: 'setkota',
    category: 'group',
    groupOnly: true,
    permission: 'group.manage',
    description: 'Atur kota default jadwal sholat/cuaca grup (.setkota Jakarta)',
    async execute({ rawArgs, msg, reply, settingsRepo }) {
      if (!rawArgs) return reply('Gunakan: `.setkota Bandung`');
      settingsRepo.set(`gc:${msg.chatId}:city`, rawArgs.trim());
      await reply(`📍 Kota default grup diatur ke *${rawArgs.trim()}*.`);
    },
  },
  {
    name: 'setrulesgrup',
    category: 'group',
    groupOnly: true,
    permission: 'group.manage',
    description: 'Ubah teks aturan grup (.setrulesgrup <aturan>)',
    async execute({ rawArgs, msg, reply, settingsRepo }) {
      if (!rawArgs) return reply('Gunakan: `.setrulesgrup 1. Sopan\n2. No spam`');
      settingsRepo.set(`gc:${msg.chatId}:rules`, rawArgs);
      await reply('✅ Aturan grup berhasil diperbarui!');
    },
  },
  {
    name: 'groupsec',
    aliases: ['gcstatus'],
    category: 'group',
    groupOnly: true,
    description: 'Lihat ringkasan status keamanan & moderasi grup',
    async execute({ msg, reply, settingsRepo }) {
      const lines = TOGGLE_FLAGS.slice(0, 8).map((f) => `• ${f.name}: *${settingsRepo.get(`gc:${msg.chatId}:${f.key}`, 'off').toUpperCase()}*`);
      await reply(`🛡️ *Keamanan Grup*\n${lines.join('\n')}`);
    },
  },
  {
    name: 'hadirlist',
    aliases: ['daftarabsen'],
    category: 'group',
    groupOnly: true,
    description: 'Lihat daftar kehadiran sesi absen aktif di grup',
    async execute({ msg, reply, db }) {
      const rows = db.prepare('SELECT user_name, checked_in_at FROM group_attendance WHERE group_id = ? ORDER BY id DESC LIMIT 30').all(msg.chatId);
      await reply(`📝 *Daftar Hadir (${rows.length})*\n${rows.map((r, i) => `${i + 1}. ${r.user_name}`).join('\n') || 'Belum ada yang absen.'}`);
    },
  },
  {
    name: 'rekapgrup',
    aliases: ['groupsummary'],
    category: 'group',
    groupOnly: true,
    description: 'Rekap singkat aktivitas grup hari ini',
    async execute({ msg, reply, db }) {
      const msgs = db.prepare('SELECT COUNT(*) AS c FROM messages WHERE chat_id = ?').get(msg.chatId)?.c || 0;
      const notes = db.prepare('SELECT COUNT(*) AS c FROM group_notes WHERE group_id = ?').get(msg.chatId)?.c || 0;
      const warns = db.prepare('SELECT COUNT(*) AS c FROM group_warnings WHERE group_id = ?').get(msg.chatId)?.c || 0;
      await reply(`📑 *Rekap Grup*\n• Total pesan tercatat: *${msgs}*\n• Catatan/List: *${notes}*\n• Total warning: *${warns}*`);
    },
  },
  {
    name: 'bukajam',
    aliases: ['tutupjam'],
    category: 'group',
    groupOnly: true,
    permission: 'group.manage',
    description: 'Simpan catatan jam buka/tutup grup (.bukajam 07:00)',
    async execute({ command, rawArgs, msg, reply, settingsRepo }) {
      if (!rawArgs) return reply(`Gunakan: \`.${command} 07:00\``);
      settingsRepo.set(`gc:${msg.chatId}:${command}`, rawArgs.trim());
      await reply(`⏰ Jadwal *${command}* disimpan: *${rawArgs.trim()}*`);
    },
  },
];
