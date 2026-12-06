export const plugins = [
  {
    name: 'daftar',
    aliases: ['reg', 'register'],
    category: 'profil',
    description: 'Daftar sebagai pengguna RYE (.daftar Nama.Umur)',
    async execute({ rawArgs, user, reply, profileRepo }) {
      const [nameRaw, ageRaw] = String(rawArgs || '').split('.');
      const name = nameRaw?.trim();
      const age = Number.parseInt(ageRaw, 10);
      if (!name || Number.isNaN(age) || age < 5 || age > 120) {
        await reply('Format: .daftar Nama.Umur\nContoh: .daftar Budi.20');
        return;
      }
      const p = profileRepo.register(user.id, { name, age });
      await reply(
        `Pendaftaran berhasil!\nNama: *${p.display_name}*\nUmur: ${p.age}\nKode Referral: \`${p.referral_code}\``
      );
    },
  },
  {
    name: 'unreg',
    aliases: ['bataldaftar', 'cancelreg'],
    category: 'profil',
    description: 'Batalkan status pendaftaran akun',
    async execute({ user, reply, profileRepo }) {
      profileRepo.unregister(user.id);
      await reply('Status pendaftaran Anda telah dihapus.');
    },
  },
  {
    name: 'profil',
    aliases: ['profile', 'me', 'level', 'lvl', 'ceklevel'],
    category: 'profil',
    description: 'Lihat profil, level, limit, energi, dan saldo Anda',
    async execute({ user, reply, profileRepo }) {
      const p = profileRepo.ensureProfile(user.id, user.name);
      await reply(
        [
          `*Profil ${p.display_name || user.name || user.phone}*`,
          `Role: ${user.role_name}`,
          `Terdaftar: ${p.registered ? 'Ya' : 'Belum'}`,
          `Level: ${p.level} (EXP: ${p.exp}/${p.level * 100})`,
          `Limit: ${p.limit_count} | Energi: ${p.energy}/200`,
          `Dompet: ${p.balance} | Bank: ${p.bank}`,
          `Ulang Tahun: ${p.birthday || '-'}`,
          `Referral: \`${p.referral_code}\``,
        ].join('\n')
      );
    },
  },
  {
    name: 'limit',
    aliases: ['ceklimit', 'energi', 'myenergi'],
    category: 'profil',
    description: 'Cek sisa limit dan energi',
    async execute({ user, reply, profileRepo }) {
      const p = profileRepo.ensureProfile(user.id, user.name);
      await reply(`Limit: *${p.limit_count}* | Energi: *${p.energy}/200*`);
    },
  },
  {
    name: 'buylimit',
    aliases: ['belilimit'],
    category: 'profil',
    description: 'Beli limit menggunakan saldo (50 koin = 1 limit)',
    async execute({ args, user, reply, profileRepo }) {
      const qty = Math.max(1, Number.parseInt(args[0], 10) || 1);
      const cost = qty * 50;
      const p = profileRepo.ensureProfile(user.id, user.name);
      if (p.balance < cost) {
        await reply(`Saldo tidak cukup. Butuh ${cost} koin (saldo Anda: ${p.balance}).`);
        return;
      }
      const updated = profileRepo.addStats(user.id, { balance: -cost, limitDelta: qty });
      await reply(`Berhasil membeli ${qty} limit! Sisa saldo: ${updated.balance} | Limit: ${updated.limit_count}.`);
    },
  },
  {
    name: 'buyenergi',
    aliases: ['belienergi', 'buyenergy'],
    category: 'profil',
    description: 'Beli energi menggunakan saldo (20 koin = +25 energi)',
    async execute({ user, reply, profileRepo }) {
      const p = profileRepo.ensureProfile(user.id, user.name);
      if (p.balance < 20) {
        await reply(`Saldo tidak cukup (butuh 20 koin, saldo Anda: ${p.balance}).`);
        return;
      }
      const updated = profileRepo.addStats(user.id, { balance: -20, energyDelta: 25 });
      await reply(`Energi ditambah +25! Energi: ${updated.energy}/200 | Saldo: ${updated.balance}.`);
    },
  },
  {
    name: 'setbday',
    aliases: ['setbirthday', 'settgl'],
    category: 'profil',
    description: 'Simpan tanggal ulang tahun (format DD-MM)',
    async execute({ args, user, reply, profileRepo }) {
      const bday = args[0];
      if (!bday || !/^\d{2}-\d{2}$/.test(bday)) {
        await reply('Format: .setbday DD-MM (contoh: .setbday 17-08)');
        return;
      }
      profileRepo.setBirthday(user.id, bday);
      await reply(`Tanggal ulang tahun disimpan: *${bday}*.`);
    },
  },
  {
    name: 'bdaylist',
    aliases: ['birthdaylist', 'listultah', 'ultahlist'],
    category: 'profil',
    description: 'Tampilkan daftar ulang tahun pengguna',
    async execute({ reply, profileRepo }) {
      const list = profileRepo.listBirthdays();
      if (list.length === 0) {
        await reply('Belum ada data ulang tahun tersimpan.');
        return;
      }
      const lines = list.map((r) => `- ${r.display_name || r.phone}: ${r.birthday}`);
      await reply(`*Daftar Ulang Tahun*\n${lines.join('\n')}`);
    },
  },
  {
    name: 'leaderboard',
    aliases: ['lb', 'toplevel', 'toprich', 'topkaya'],
    category: 'profil',
    description: 'Tampilkan papan peringkat saldo/level',
    async execute({ args, reply, profileRepo }) {
      const mode = args[0]?.toLowerCase() === 'level' ? 'level' : 'balance';
      const rows = profileRepo.getLeaderboard(mode, 10);
      if (rows.length === 0) {
        await reply('Belum ada data leaderboard.');
        return;
      }
      const lines = rows.map(
        (r, i) => `${i + 1}. ${r.display_name || r.phone} — Lv.${r.level} | Saldo: ${r.balance}`
      );
      await reply(`*Leaderboard (${mode.toUpperCase()})*\n${lines.join('\n')}`);
    },
  },
];
