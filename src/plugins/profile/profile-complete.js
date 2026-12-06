export const plugins = [
  {
    name: 'belipremium',
    aliases: ['buyprem', 'buypremium', 'premiumshop', 'premshop'],
    category: 'profil',
    description: 'Beli upgrade status Premium dengan 5.000 koin RPG (.belipremium beli)',
    async execute({ args, user, msg, reply, profileRepo, permissionService }) {
      const p = profileRepo.ensureProfile(user.id, user.name);
      const action = (args[0] || '').toLowerCase();
      if (action !== 'beli' && action !== 'confirm') {
        return reply(
          `💎 *Toko Premium RYE*\n` +
          `• Paket Upgrade Premium: *5.000 koin*\n` +
          `• Saldo dompet kamu: *${p.balance.toLocaleString('id-ID')} koin*\n\n` +
          `Ketik \`.belipremium beli\` untuk membeli, atau hubungi \`.owner\` untuk pembelian via transfer.`
        );
      }
      if (user.role_name === 'owner' || user.role_name === 'premium') {
        return reply(`Status kamu sudah *${user.role_name.toUpperCase()}*!`);
      }
      if (p.balance < 5000) {
        return reply(`Koin belum cukup (punya ${p.balance.toLocaleString('id-ID')}/5.000 koin).`);
      }
      profileRepo.addStats(user.id, { balance: -5000 });
      permissionService.setUserRole(msg.senderJid, 'premium');
      await reply('🎉 Selamat! Kamu resmi menjadi pengguna *PREMIUM* RYE!');
    },
  },
  {
    name: 'belifitur',
    aliases: ['buyfeature', 'buyfitur', 'purchasefeature'],
    category: 'profil',
    description: 'Beli paket boost +50 limit & +50 energi seharga 500 koin (.belifitur)',
    async execute({ user, reply, profileRepo }) {
      const p = profileRepo.ensureProfile(user.id, user.name);
      if (p.balance < 500) {
        return reply(`Butuh *500 koin* untuk Paket Boost (+50 limit & +50 energi). Saldo kamu: *${p.balance}* koin.`);
      }
      const updated = profileRepo.addStats(user.id, { balance: -500, dailyLimit: 50, energy: 50 });
      await reply(`✅ *Paket Boost Aktif!*\n• Limit: *${updated.daily_limit}*\n• Energi: *${updated.energy}*\n• Sisa dompet: *${updated.balance}* koin`);
    },
  },
  {
    name: 'purchaseenergi',
    category: 'profil',
    description: 'Beli energi RPG (10 koin = +1 energi) (.purchaseenergi [jumlah])',
    async execute({ args, user, reply, profileRepo }) {
      const qty = Math.min(200, Math.max(1, Number.parseInt(args[0] || '10', 10) || 10));
      const cost = qty * 10;
      const p = profileRepo.ensureProfile(user.id, user.name);
      if (p.balance < cost) {
        return reply(`Butuh *${cost}* koin untuk +${qty} energi (saldo: ${p.balance}).`);
      }
      const updated = profileRepo.addStats(user.id, { balance: -cost, energy: qty });
      await reply(`⚡ Berhasil beli *+${qty} energi* seharga *${cost}* koin!\nEnergi sekarang: *${updated.energy}*`);
    },
  },
  {
    name: 'canceldaftar',
    aliases: ['regcancel'],
    category: 'profil',
    description: 'Batalkan pendaftaran profil RPG/level kamu',
    async execute({ user, reply, db }) {
      const res = db.prepare('DELETE FROM user_profiles WHERE user_id = ?').run(user.id);
      if (!res.changes) return reply('Profil kamu memang belum terdaftar.');
      await reply('✅ Pendaftaran profil berhasil dibatalkan. Ketik `.daftar <nama>` kapan saja untuk mendaftar ulang.');
    },
  },
  {
    name: 'daftarlist',
    aliases: ['listuser'],
    category: 'profil',
    description: 'Lihat daftar pengguna yang terdaftar di RYE',
    async execute({ reply, db }) {
      const rows = db
        .prepare(
          `SELECT u.phone, u.jid, u.name, r.name AS role_name
           FROM users u JOIN roles r ON r.id = u.role_id
           ORDER BY r.priority DESC, u.id ASC LIMIT 30`
        )
        .all();
      const lines = rows.map((u, i) => {
        const lid = u.jid.endsWith('@lid') ? u.jid.split('@')[0] : '';
        const phone = u.phone && u.phone !== lid ? `+${u.phone}` : '(menunggu nomor asli)';
        return `${i + 1}. ${phone} — *${u.name || 'Tanpa Nama'}* (${u.role_name})`;
      });
      await reply(`👥 *Daftar Pengguna RYE (${rows.length})*\n${lines.join('\n') || 'Belum ada pengguna.'}`);
    },
  },
  {
    name: 'formathastag',
    category: 'profil',
    description: 'Lihat format & hastag profil kamu saat ini',
    async execute({ user, reply, settingsRepo }) {
      const current = settingsRepo.get(`hashtag:${user.id}`, '(belum diatur)');
      await reply(
        `🏷️ *Format Hastag Profil*\n` +
        `• Hastag kamu sekarang: *${current}*\n` +
        `• Cara ubah: \`.sethastag #CodingSantai #RYE\`\n` +
        `• Maksimal 60 karakter.`
      );
    },
  },
  {
    name: 'levelnotif',
    category: 'profil',
    description: 'Aktif/nonaktifkan notifikasi naik level (.levelnotif on|off)',
    async execute({ args, user, reply, settingsRepo }) {
      const mode = (args[0] || '').toLowerCase();
      const key = `levelnotif:${user.id}`;
      if (!['on', 'off'].includes(mode)) {
        return reply(`🔔 Notifikasi level kamu: *${settingsRepo.get(key, 'on').toUpperCase()}*\nGunakan: \`.levelnotif on\` atau \`.levelnotif off\``);
      }
      settingsRepo.set(key, mode);
      await reply(`✅ Notifikasi naik level diatur ke *${mode.toUpperCase()}*.`);
    },
  },
  {
    name: 'refer',
    aliases: ['referal'],
    category: 'profil',
    description: 'Klaim kode referral teman untuk bonus +100 koin (.refer <KODE>)',
    async execute({ args, user, reply, profileRepo, settingsRepo }) {
      const myCode = `RYE-${Buffer.from(String(user.id)).toString('hex').slice(0, 8).toUpperCase()}`;
      const code = (args[0] || '').trim().toUpperCase();
      if (!code) {
        return reply(`🔗 *Kode Referral Kamu:* \`${myCode}\`\nBagikan ke teman, atau klaim kode teman dengan \`.refer RYE-XXXX\`.`);
      }
      if (code === myCode) return reply('Tidak bisa mengklaim kode referral milik sendiri.');
      const claimedKey = `ref_claimed:${user.id}`;
      if (settingsRepo.get(claimedKey)) return reply('Kamu sudah pernah mengklaim bonus referral sebelumnya.');
      if (!code.startsWith('RYE-')) return reply('Format kode referral tidak valid (harus diawali `RYE-`).');
      profileRepo.ensureProfile(user.id, user.name);
      const updated = profileRepo.addStats(user.id, { balance: 100, xp: 25 });
      settingsRepo.set(claimedKey, code);
      await reply(`🎉 Kode referral *${code}* berhasil diklaim!\nBonus: *+100 koin* & *+25 EXP* (Dompet: ${updated.balance}).`);
    },
  },
];
