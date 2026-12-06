const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

function addItem(db, userId, itemKey, delta) {
  db.prepare(
    `INSERT INTO rpg_inventories (user_id, item_key, quantity)
     VALUES (?, ?, ?)
     ON CONFLICT(user_id, item_key) DO UPDATE SET quantity = MAX(0, quantity + excluded.quantity)`
  ).run(userId, itemKey, delta);
}

const WORLD_JOBS = [
  { name: 'berdagang', min: 40, max: 110, xp: 25, desc: 'Berdagang di pasar kota RPG' },
  { name: 'berladang', min: 25, max: 75, xp: 20, item: 'gandum', desc: 'Menggarap ladang pertanian RPG' },
  { name: 'bengkel', min: 35, max: 95, xp: 22, desc: 'Servis kendaraan di bengkel RPG' },
  { name: 'gojek', min: 30, max: 85, xp: 20, desc: 'Narik orderan Gojek RPG' },
  { name: 'grab', min: 30, max: 85, xp: 20, desc: 'Narik orderan Grab RPG' },
  { name: 'taksi', min: 35, max: 100, xp: 24, desc: 'Nyetir taksi kota RPG' },
  { name: 'warteg', min: 30, max: 90, xp: 22, item: 'roti', desc: 'Jualan lauk di warteg RPG' },
  { name: 'warnet', min: 25, max: 80, xp: 18, desc: 'Jaga operator warnet RPG' },
  { name: 'konser', min: 60, max: 160, xp: 40, desc: 'Manggung konser musik RPG' },
  { name: 'liveig', min: 20, max: 75, xp: 18, desc: 'Live streaming Instagram dapat gift' },
  { name: 'livetiktok', aliases: ['livett'], min: 25, max: 95, xp: 22, desc: 'Live TikTok dapat saweran koin' },
  { name: 'liveyt', min: 35, max: 120, xp: 28, desc: 'Live YouTube dapat Superchat' },
  { name: 'streamer', min: 40, max: 130, xp: 30, desc: 'Kerja jadi game streamer RPG' },
  { name: 'vtuber', min: 45, max: 140, xp: 32, desc: 'Debut & stream jadi VTuber RPG' },
  { name: 'desain', min: 40, max: 120, xp: 28, desc: 'Kerja proyek desain grafis RPG' },
  { name: 'nulis', min: 25, max: 85, xp: 22, desc: 'Nulis artikel/novel berbayar RPG' },
  { name: 'polisi', min: 45, max: 115, xp: 30, desc: 'Patroli keamanan kota RPG' },
  { name: 'hitman', min: 60, max: 170, xp: 45, desc: 'Misi kontrak boss dungeon RPG' },
  { name: 'koboy', min: 40, max: 110, xp: 28, desc: 'Petualangan koboi padang pasir RPG' },
  { name: 'pelabuhan', min: 35, max: 100, xp: 24, item: 'ikan', desc: 'Kerja bongkar muat pelabuhan RPG' },
  { name: 'pedagang', min: 45, max: 125, xp: 28, desc: 'Ekspor-impor barang dagangan RPG' },
  { name: 'ekspedisi', min: 55, max: 150, xp: 38, item: 'emas', desc: 'Ekspedisi jarak jauh cari artefak' },
  { name: 'nambalban', min: 20, max: 65, xp: 15, desc: 'Buka jasa tambal ban RPG' },
  { name: 'endorse', min: 50, max: 145, xp: 35, desc: 'Terima job endorse produk RPG' },
  { name: 'fyp', min: 30, max: 110, xp: 25, desc: 'Konten masuk FYP dapat bonus ad-revenue' },
  { name: 'alchemy', aliases: ['brew'], min: 30, max: 90, xp: 30, item: 'potion', desc: 'Meracik ramuan alkimia RPG' },
  { name: 'arena', min: 55, max: 150, xp: 40, desc: 'Bertarung di Colosseum Arena RPG' },
  { name: 'bigboss', min: 100, max: 260, xp: 80, item: 'berlian', desc: 'Lawan World Big Boss RPG' },
  { name: 'blacksmith', aliases: ['tempa'], min: 40, max: 110, xp: 30, item: 'besi', desc: 'Menempa senjata di pandai besi' },
  { name: 'bounty', min: 60, max: 165, xp: 42, desc: 'Berburu buronan papan bounty RPG' },
  { name: 'bukapeti', aliases: ['openbox', 'chest'], min: 35, max: 140, xp: 25, item: 'emas', desc: 'Buka peti harta karun acak' },
  { name: 'enchant', min: 20, max: 70, xp: 35, desc: 'Enchant perlengkapan untuk bonus EXP' },
  { name: 'fightnaga', min: 110, max: 280, xp: 90, item: 'berlian', desc: 'Tantang Naga Api legendaris' },
  { name: 'fightphonix', min: 95, max: 240, xp: 75, item: 'emas', desc: 'Tantang Phoenix abadi' },
  { name: 'raid', min: 75, max: 200, xp: 60, item: 'emas', desc: 'Ikut raid dungeon mingguan' },
  { name: 'treasure', min: 50, max: 160, xp: 35, item: 'berlian', desc: 'Gali titik peta harta karun' },
  { name: 'upgrade', min: 15, max: 40, xp: 45, desc: 'Upgrade skill & perlengkapan karakter' },
  { name: 'upgradeatm', min: 20, max: 50, xp: 25, desc: 'Tingkatkan kapasitas limit tabungan ATM' },
  { name: 'bansos', min: 50, max: 100, xp: 10, desc: 'Klaim bantuan sosial koin RPG' },
  { name: 'airdrop', min: 40, max: 150, xp: 20, desc: 'Tangkap kotak airdrop koin acak' },
];

export const plugins = [
  ...WORLD_JOBS.map((j) => ({
    name: j.name,
    aliases: j.aliases || [],
    category: 'rpg',
    permission: 'game.play',
    cooldownMs: 15000,
    description: j.desc,
    async execute({ user, reply, profileRepo, db }) {
      profileRepo.ensureProfile(user.id, user.name);
      const coin = rand(j.min, j.max);
      profileRepo.addStats(user.id, { balance: coin, xp: j.xp });
      let extra = '';
      if (j.item) {
        addItem(db, user.id, j.item, 1);
        extra = `\n• Loot: +1 ${j.item}`;
      }
      await reply(`⚔️ *RPG • ${j.name.toUpperCase()}*\n${j.desc} berhasil!\n• Koin: +${coin}\n• EXP: +${j.xp}${extra}`);
    },
  })),
  {
    name: 'clanbank',
    aliases: ['kasclan'],
    category: 'rpg',
    description: 'Cek saldo kas clan kamu',
    async execute({ user, reply, db }) {
      const m = db.prepare('SELECT c.name, c.level, c.xp FROM clan_members cm JOIN clans c ON c.id = cm.clan_id WHERE cm.user_id = ?').get(user.id);
      if (!m) return reply('Kamu belum bergabung dengan clan. Buat dengan `.clancreate <nama>`.');
      await reply(`*Kas Clan ${m.name}*\n• Level: *${m.level}*\n• Clan XP: *${m.xp}*`);
    },
  },
  {
    name: 'clanboss',
    aliases: ['clanraid'],
    category: 'rpg',
    cooldownMs: 25000,
    description: 'Serang Boss Clan bersama anggota clan',
    async execute({ user, reply, db, profileRepo }) {
      const m = db.prepare('SELECT c.id, c.name FROM clan_members cm JOIN clans c ON c.id = cm.clan_id WHERE cm.user_id = ?').get(user.id);
      if (!m) return reply('Gabung clan dulu untuk menyerang Boss Clan.');
      const dmg = rand(150, 450);
      db.prepare('UPDATE clans SET xp = xp + ? WHERE id = ?').run(40, m.id);
      profileRepo.addStats(user.id, { balance: 85, xp: 35 });
      await reply(`🐉 *CLAN BOSS (${m.name})*\nSeranganmu memberi *${dmg} DMG*!\nClan +40 XP | Kamu +85 koin & +35 EXP.`);
    },
  },
  {
    name: 'clancheckin',
    aliases: ['dailyclan'],
    category: 'rpg',
    cooldownMs: 30000,
    description: 'Absen harian clan untuk tambah Clan XP',
    async execute({ user, reply, db, profileRepo }) {
      const m = db.prepare('SELECT c.id, c.name FROM clan_members cm JOIN clans c ON c.id = cm.clan_id WHERE cm.user_id = ?').get(user.id);
      if (!m) return reply('Kamu belum punya clan.');
      db.prepare('UPDATE clans SET xp = xp + 25 WHERE id = ?').run(m.id);
      profileRepo.addStats(user.id, { balance: 40, xp: 20 });
      await reply(`✅ *Check-in Clan ${m.name}*\nClan +25 XP | Bonus +40 koin!`);
    },
  },
  {
    name: 'clandesc',
    category: 'rpg',
    description: 'Lihat deskripsi & info ringkas clan',
    async execute({ user, reply, db }) {
      const m = db.prepare('SELECT c.* FROM clan_members cm JOIN clans c ON c.id = cm.clan_id WHERE cm.user_id = ?').get(user.id);
      if (!m) return reply('Kamu belum tergabung dalam clan.');
      await reply(`*Clan ${m.name}*\nLevel: ${m.level} | XP: ${m.xp}\nOwner: ${m.owner_id}`);
    },
  },
  {
    name: 'clanlb',
    aliases: ['topclan', 'clanrank'],
    category: 'rpg',
    description: 'Papan peringkat clan teratas',
    async execute({ reply, db }) {
      const rows = db.prepare('SELECT name, level, xp FROM clans ORDER BY xp DESC LIMIT 10').all();
      if (!rows.length) return reply('Belum ada clan terdaftar.');
      await reply(`🏆 *Top Clan RYE*\n${rows.map((r, i) => `${i + 1}. *${r.name}* — Lv.${r.level} (${r.xp} XP)`).join('\n')}`);
    },
  },
  {
    name: 'clanleave',
    category: 'rpg',
    description: 'Keluar dari clan saat ini',
    async execute({ user, reply, db }) {
      const res = db.prepare('DELETE FROM clan_members WHERE user_id = ?').run(user.id);
      if (!res.changes) return reply('Kamu tidak sedang berada di clan mana pun.');
      await reply('Kamu telah keluar dari clan.');
    },
  },
  {
    name: 'clanlevel',
    aliases: ['clanupgrade'],
    category: 'rpg',
    description: 'Naikkan level clan jika Clan XP mencukupi (butuh 200 XP)',
    async execute({ user, reply, db }) {
      const m = db.prepare('SELECT c.* FROM clan_members cm JOIN clans c ON c.id = cm.clan_id WHERE cm.user_id = ?').get(user.id);
      if (!m) return reply('Kamu belum punya clan.');
      if (m.xp < 200) return reply(`Clan XP belum cukup (${m.xp}/200).`);
      db.prepare('UPDATE clans SET level = level + 1, xp = xp - 200 WHERE id = ?').run(m.id);
      await reply(`🎉 Clan *${m.name}* naik ke *Level ${m.level + 1}*!`);
    },
  },
  {
    name: 'clanmembers',
    category: 'rpg',
    description: 'Lihat daftar anggota clan kamu',
    async execute({ user, reply, db }) {
      const m = db.prepare('SELECT c.id, c.name FROM clan_members cm JOIN clans c ON c.id = cm.clan_id WHERE cm.user_id = ?').get(user.id);
      if (!m) return reply('Kamu belum tergabung di clan.');
      const members = db.prepare('SELECT user_id, role FROM clan_members WHERE clan_id = ?').all(m.id);
      await reply(`*Anggota Clan ${m.name} (${members.length})*\n${members.map((x, i) => `${i + 1}. ${x.user_id} (${x.role})`).join('\n')}`);
    },
  },
  {
    name: 'clanwar',
    category: 'rpg',
    cooldownMs: 30000,
    description: 'Simulasi perang antar clan berhadiah XP',
    async execute({ user, reply, db, profileRepo }) {
      const m = db.prepare('SELECT c.id, c.name FROM clan_members cm JOIN clans c ON c.id = cm.clan_id WHERE cm.user_id = ?').get(user.id);
      if (!m) return reply('Gabung clan dulu untuk ikut Clan War.');
      const win = Math.random() < 0.6;
      if (win) {
        db.prepare('UPDATE clans SET xp = xp + 60 WHERE id = ?').run(m.id);
        profileRepo.addStats(user.id, { balance: 100, xp: 40 });
        return reply(`⚔️ *CLAN WAR*\nClan *${m.name}* MENANG telak! Clan +60 XP | Kamu +100 koin.`);
      }
      await reply(`⚔️ *CLAN WAR*\nPertarungan sengit! Clan *${m.name}* bertahan imbang. Coba lagi nanti!`);
    },
  },
  {
    name: 'marry',
    aliases: ['nikah', 'wedding'],
    category: 'rpg',
    description: 'Nikah RPG seru-seruan (.marry <nama_pasangan>)',
    async execute({ rawArgs, user, reply }) {
      if (!rawArgs) return reply('Gunakan: `.marry <nama_pasangan>`');
      await reply(`💍 *Selamat Menempuh Hidup Baru (RPG)!*\n*${user.name}* & *${rawArgs}* resmi menjadi pasangan RPG hari ini! 🎉`);
    },
  },
  {
    name: 'divorce',
    aliases: ['cerai'],
    category: 'rpg',
    description: 'Akhiri status pasangan RPG (.divorce)',
    async execute({ user, reply }) {
      await reply(`💔 *${user.name}* kembali berstatus single di dunia RPG.`);
    },
  },
  {
    name: 'lbkaya',
    aliases: ['topkaya', 'toprich'],
    category: 'rpg',
    description: 'Peringkat pemain terkaya (Dompet + Bank)',
    async execute({ reply, db }) {
      const rows = db.prepare('SELECT name, (balance + bank) AS wealth FROM user_profiles ORDER BY wealth DESC LIMIT 10').all();
      if (!rows.length) return reply('Belum ada data pemain.');
      await reply(`💰 *Top 10 Sultan RYE*\n${rows.map((r, i) => `${i + 1}. *${r.name}* — ${r.wealth.toLocaleString('id-ID')} koin`).join('\n')}`);
    },
  },
  {
    name: 'lbmiskin',
    aliases: ['topmiskin'],
    category: 'rpg',
    description: 'Peringkat pemain paling hemat (saldo terendah)',
    async execute({ reply, db }) {
      const rows = db.prepare('SELECT name, (balance + bank) AS wealth FROM user_profiles ORDER BY wealth ASC LIMIT 10').all();
      if (!rows.length) return reply('Belum ada data pemain.');
      await reply(`🪙 *Top 10 Pejuang Koin RYE*\n${rows.map((r, i) => `${i + 1}. *${r.name}* — ${r.wealth.toLocaleString('id-ID')} koin`).join('\n')}`);
    },
  },
  {
    name: 'exptocoin',
    aliases: ['exptokoin'],
    category: 'rpg',
    description: 'Tukar 50 EXP menjadi 100 koin (.exptocoin)',
    async execute({ user, reply, profileRepo }) {
      const p = profileRepo.ensureProfile(user.id, user.name);
      if (p.xp < 50) return reply(`EXP belum cukup (${p.xp}/50).`);
      const u = profileRepo.addStats(user.id, { xp: -50, balance: 100 });
      await reply(`🔄 Berhasil menukar *50 EXP* → *+100 koin*!\nDompet: ${u.balance} | EXP: ${u.xp}`);
    },
  },
  {
    name: 'gift',
    aliases: ['kasih'],
    category: 'rpg',
    description: 'Kirim koin RPG ke teman (.gift <jumlah> <nama>)',
    async execute({ args, user, reply, profileRepo }) {
      const amt = Number.parseInt(args[0], 10);
      const target = args.slice(1).join(' ');
      const p = profileRepo.ensureProfile(user.id, user.name);
      if (!amt || amt <= 0 || !target || p.balance < amt) {
        return reply(`Gunakan: \`.gift <jumlah> <nama>\` (saldo: ${p.balance})`);
      }
      profileRepo.addStats(user.id, { balance: -amt });
      await reply(`🎁 *${user.name}* menghadiahkan *${amt}* koin kepada *${target}*!`);
    },
  },
];
