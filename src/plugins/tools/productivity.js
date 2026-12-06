function parseDurationMs(raw) {
  const m = String(raw || '').trim().match(/^(\d+)(s|m|h)$/i);
  if (!m) return null;
  const val = Number(m[1]);
  const unit = m[2].toLowerCase();
  const mult = unit === 's' ? 1000 : unit === 'm' ? 60_000 : 3_600_000;
  return val * mult;
}

export const plugins = [
  {
    name: 'note',
    aliases: ['notes', 'catat'],
    category: 'tools',
    permission: 'tools.use',
    description: 'Catatan pribadi (.note add judul|isi | list | get judul | del judul)',
    async execute({ args, msg, reply, settingsRepo }) {
      const key = `pnotes:${msg.senderJid}`;
      const notes = JSON.parse(settingsRepo.get(key, '{}'));
      const sub = (args[0] || 'list').toLowerCase();
      const rest = args.slice(1).join(' ').trim();

      if (sub === 'add') {
        const [titleRaw, ...bodyParts] = rest.split('|');
        const title = titleRaw?.trim().toLowerCase();
        const body = bodyParts.join('|').trim();
        if (!title || !body) return reply('Format: .note add judul | isi catatan');
        notes[title] = body;
        settingsRepo.set(key, JSON.stringify(notes));
        return reply(`Catatan pribadi *${title}* disimpan.`);
      }
      if (sub === 'get') {
        const val = notes[rest.toLowerCase()];
        return reply(val ? `*Catatan: ${rest}*\n\n${val}` : `Catatan '${rest}' tidak ditemukan.`);
      }
      if (sub === 'del') {
        if (!notes[rest.toLowerCase()]) return reply(`Catatan '${rest}' tidak ditemukan.`);
        delete notes[rest.toLowerCase()];
        settingsRepo.set(key, JSON.stringify(notes));
        return reply(`Catatan '${rest}' dihapus.`);
      }
      const keys = Object.keys(notes);
      if (keys.length === 0) return reply('Belum ada catatan pribadi. Tambah dengan `.note add judul | isi`.');
      await reply(`*Catatan Pribadi (${keys.length})*\n${keys.map((k) => `- ${k}`).join('\n')}`);
    },
  },
  {
    name: 'catatuang',
    aliases: ['keuangan', 'uang'],
    category: 'tools',
    permission: 'tools.use',
    description: 'Catat pemasukan/pengeluaran pribadi (.catatuang +50000 gaji | -20000 makan | rekap | reset)',
    async execute({ args, msg, reply, settingsRepo }) {
      const key = `ledger:${msg.senderJid}`;
      const entries = JSON.parse(settingsRepo.get(key, '[]'));
      const first = (args[0] || 'rekap').toLowerCase();

      if (first === 'reset') {
        settingsRepo.set(key, '[]');
        return reply('Catatan keuangan pribadi direset.');
      }
      if (first === 'rekap' || first === 'list') {
        if (entries.length === 0) return reply('Belum ada transaksi. Contoh: `.catatuang +100000 gaji` atau `.catatuang -25000 kopi`.');
        let totalIn = 0;
        let totalOut = 0;
        for (const e of entries) {
          if (e.amount >= 0) totalIn += e.amount;
          else totalOut += Math.abs(e.amount);
        }
        const recent = entries
          .slice(-5)
          .map((e) => `${e.amount >= 0 ? '➕' : '➖'} Rp ${Math.abs(e.amount).toLocaleString('id-ID')} (${e.note})`)
          .join('\n');
        return reply(
          `*Rekap Keuangan*\nPemasukan: Rp ${totalIn.toLocaleString('id-ID')}\nPengeluaran: Rp ${totalOut.toLocaleString('id-ID')}\nSaldo Bersih: *Rp ${(totalIn - totalOut).toLocaleString('id-ID')}*\n\n*5 Transaksi Terakhir:*\n${recent}`
        );
      }

      const amount = Number.parseInt(first, 10);
      const note = args.slice(1).join(' ') || 'Tanpa keterangan';
      if (Number.isNaN(amount) || amount === 0) {
        return reply('Format: .catatuang +50000 gaji | -20000 makan | rekap | reset');
      }
      entries.push({ amount, note, date: new Date().toISOString().slice(0, 10) });
      settingsRepo.set(key, JSON.stringify(entries.slice(-100)));
      await reply(
        `Tercatat: ${amount >= 0 ? 'Pemasukan' : 'Pengeluaran'} *Rp ${Math.abs(amount).toLocaleString('id-ID')}* (${note}).`
      );
    },
  },
  {
    name: 'remind',
    aliases: ['ingatkan', 'pengingat'],
    category: 'tools',
    permission: 'tools.use',
    description: 'Setel pengingat otomatis (.remind <10s|5m|1h> <pesan>)',
    async execute({ args, msg, reply, whatsapp }) {
      const ms = parseDurationMs(args[0]);
      const text = args.slice(1).join(' ').trim();
      if (!ms || ms > 24 * 3_600_000 || !text) {
        return reply('Format: .remind <durasi: 30s/10m/1h> <pesan pengingat>');
      }
      await reply(`⏰ Pengingat disetel untuk *${args[0]}* dari sekarang: _${text}_`);
      const timer = setTimeout(() => {
        if (whatsapp) {
          whatsapp
            .sendMessage(msg.chatId, { text: `🔔 *PENGINGAT!*\n${text}` }, { quoted: msg.raw })
            .catch(() => {});
        }
      }, ms);
      timer.unref?.();
    },
  },
  {
    name: 'pomodoro',
    aliases: ['fokus'],
    category: 'tools',
    permission: 'tools.use',
    description: 'Mulai timer fokus Pomodoro (.pomodoro [menit=25])',
    async execute({ args, msg, reply, whatsapp }) {
      const mins = Math.max(1, Math.min(90, Number.parseInt(args[0], 10) || 25));
      await reply(`🍅 *Pomodoro ${mins} menit dimulai!* Tetap fokus, RYE akan mengingatkan saat selesai.`);
      const timer = setTimeout(() => {
        if (whatsapp) {
          whatsapp
            .sendMessage(msg.chatId, { text: `✅ *Sesi Pomodoro ${mins} menit selesai!* Waktunya istirahat 5 menit.` })
            .catch(() => {});
        }
      }, mins * 60_000);
      timer.unref?.();
    },
  },
  {
    name: 'datediff',
    aliases: ['selisih', 'countdown', 'hitungmundur'],
    category: 'tools',
    permission: 'tools.use',
    description: 'Hitung selisih hari ke tanggal target (.countdown YYYY-MM-DD)',
    async execute({ args, reply }) {
      const target = new Date(`${args[0]}T00:00:00Z`);
      if (Number.isNaN(target.getTime())) {
        return reply('Format: .countdown YYYY-MM-DD (contoh: .countdown 2027-01-01)');
      }
      const today = new Date();
      const diffDays = Math.ceil((target.getTime() - today.getTime()) / 86_400_000);
      await reply(
        diffDays >= 0
          ? `⏳ Menuju *${args[0]}*: *${diffDays} hari lagi*.`
          : `📅 Tanggal *${args[0]}* telah berlalu *${Math.abs(diffDays)} hari yang lalu*.`
      );
    },
  },
  {
    name: 'afk',
    category: 'tools',
    permission: 'tools.use',
    description: 'Tandai status AFK Anda (.afk [alasan])',
    async execute({ rawArgs, msg, reply, settingsRepo }) {
      const reason = rawArgs || 'Sedang tidak di tempat';
      settingsRepo.set(`afk:${msg.senderJid}`, JSON.stringify({ reason, since: Date.now() }));
      await reply(`💤 Anda sekarang berstatus *AFK*: _${reason}_`);
    },
  },
];
