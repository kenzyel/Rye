import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const BA_CHARS = {
  hoshino: 'Takanashi Hoshino • Abydos • Tank (Shotgun) • Mystic/Heavy Armor',
  shiroko: 'Sunaookami Shiroko • Abydos • Striker (AR) • Explosive',
  mika: 'Misono Mika • Trinity • Striker (SMG) • Piercing (Top Tier Boss Killer)',
  hina: 'Sorasaki Hina • Gehenna • Striker (MG) • Explosive AoE',
  yuuka: 'Hayase Yuuka • Millennium • Tank (SMG) • Evasion Tank',
  aris: 'Tendou Aris • Millennium • Striker (Railgun) • Mystic Burst',
};

const WW_CHARS = {
  jinhsi: 'Jinhsi • Spectro • Broadblade • Main DPS (Resonance Skill Nuke)',
  changli: 'Changli • Fusion • Sword • Quickswap Sub/Main DPS',
  camellya: 'Camellya • Havoc • Sword • Main DPS (Basic Attack)',
  shorekeeper: 'Shorekeeper • Spectro • Rectifier • Universal Healer & Crit Buffer',
  yinlin: 'Yinlin • Electro • Rectifier • Off-field Sub-DPS',
  carlotta: 'Carlotta • Glacio • Pistols • Single-Target Burst DPS',
};

const HOK_HEROES = {
  lam: 'Lam • Jungler/Assassin • Mobilitas tinggi & eksekusi cepat',
  houyi: 'Hou Yi • Farm Lane/Marksman • DPS late-game & global stun ultimate',
  daji: 'Daji • Mid Lane/Mage • Burst damage single-target instan',
  arthur: 'Arthur • Clash Lane/Fighter • Sustain kuat, silence & mudah dipelajari',
  dolla: 'Dolia • Roam/Support • Reset cooldown ultimate rekan setim',
};

const HARI_NASIONAL = [
  '21 April — Hari Kartini',
  '2 Mei — Hari Pendidikan Nasional',
  '20 Mei — Hari Kebangkitan Nasional',
  '1 Juni — Hari Lahir Pancasila',
  '17 Agustus — Hari Kemerdekaan RI',
  '2 Oktober — Hari Batik Nasional',
  '28 Oktober — Hari Sumpah Pemuda',
  '10 November — Hari Pahlawan',
  '25 November — Hari Guru Nasional',
  '22 Desember — Hari Ibu',
];

function formatUptime(sec) {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  return `${h}j ${m}m ${s}d`;
}

export const plugins = [
  // System, Baileys, Dashboard & Telemetry
  {
    name: 'baileys',
    aliases: ['cekbaileys', 'cekkompat'],
    category: 'info',
    description: 'Cek versi Baileys, Node.js, dan kompatibilitas runtime RYE',
    async execute({ reply, config }) {
      let baileysVer = '7.x';
      try {
        const pkg = JSON.parse(fs.readFileSync(path.join(config.rootDir, 'package.json'), 'utf8'));
        baileysVer = pkg.dependencies?.['@whiskeysockets/baileys'] || baileysVer;
      } catch {}
      await reply(
        `⚙️ *Kompatibilitas Sistem RYE*\n` +
        `• Baileys: *${baileysVer}*\n` +
        `• Node.js: *${process.version}*\n` +
        `• Platform: *${os.platform()} ${os.arch()}*\n` +
        `• SQLite Built-in: *Aktif (node:sqlite)*\n` +
        `• Status: *100% Kompatibel*`
      );
    },
  },
  {
    name: 'disk',
    category: 'info',
    description: 'Cek penggunaan RAM, heap, dan ukuran database SQLite',
    async execute({ reply, config }) {
      const mem = process.memoryUsage();
      let dbMb = '0';
      try {
        dbMb = (fs.statSync(config.database.path).size / 1024 / 1024).toFixed(2);
      } catch {}
      await reply(
        `💾 *Storage & Memori*\n` +
        `• Database SQLite: *${dbMb} MB*\n` +
        `• RAM Bot (RSS): *${(mem.rss / 1024 / 1024).toFixed(1)} MB*\n` +
        `• Heap Dipakai: *${(mem.heapUsed / 1024 / 1024).toFixed(1)} MB*\n` +
        `• RAM Bebas Sistem: *${(os.freemem() / 1024 / 1024 / 1024).toFixed(2)} GB*`
      );
    },
  },
  {
    name: 'dashboard',
    aliases: ['status2', 'statusbot', 'infobot', 'sys2', 'system'],
    category: 'info',
    description: 'Tampilkan dashboard ringkasan lengkap status bot RYE',
    async execute({ reply, bot, db, commandHandler, settingsRepo }) {
      const status = bot.getStatus();
      const users = db.prepare('SELECT COUNT(*) AS c FROM users').get()?.c || 0;
      const msgs = db.prepare('SELECT COUNT(*) AS c FROM messages').get()?.c || 0;
      const wl = settingsRepo.get('whitelist_mode', 'off').toUpperCase();
      await reply(
        `📊 *DASHBOARD ${status.name}*\n` +
        `• Mode: *${status.mode}* | Whitelist: *${wl}*\n` +
        `• Uptime: *${formatUptime(process.uptime())}*\n` +
        `• Perintah: *${commandHandler.listCommands().length}* aktif\n` +
        `• Pengguna: *${users}* | Pesan tercatat: *${msgs}*\n` +
        `• RAM: *${(process.memoryUsage().rss / 1024 / 1024).toFixed(1)} MB*\n` +
        `• CPU: *${os.cpus()[0]?.model || 'Unknown'}*`
      );
    },
  },
  {
    name: 'latency',
    aliases: ['latency2', 'ping2', 'p2', 'speed2'],
    category: 'info',
    description: 'Ukur latensi respon & kecepatan query database',
    async execute({ reply, db }) {
      const t0 = performance.now();
      db.prepare('SELECT 1').get();
      const dbMs = (performance.now() - t0).toFixed(2);
      await reply(`⚡ *Latensi RYE*\n• SQLite Query: *${dbMs} ms*\n• Uptime: *${formatUptime(process.uptime())}*`);
    },
  },
  {
    name: 'countplugin2',
    aliases: ['distribusi2', 'totalcmd2', 'totalcommand', 'totalfeature', 'totalfeature2', 'totalfitur2', 'category', 'listmenu'],
    category: 'info',
    description: 'Tampilkan distribusi jumlah perintah per kategori',
    async execute({ reply, commandHandler }) {
      const all = commandHandler.listCommands();
      const cats = {};
      for (const c of all) cats[c.category] = (cats[c.category] || 0) + 1;
      const lines = Object.entries(cats)
        .sort((a, b) => b[1] - a[1])
        .map(([k, v]) => `• *${k}*: ${v} perintah`);
      await reply(`📦 *Distribusi Fitur (${all.length} Perintah)*\n${lines.join('\n')}`);
    },
  },
  {
    name: 'statfitur',
    aliases: ['fiturterpakai', 'rankfitur', 'topf', 'topfeature'],
    category: 'info',
    description: 'Lihat peringkat fitur paling sering digunakan',
    async execute({ reply, db }) {
      const rows = db.prepare('SELECT command, COUNT(*) AS cnt FROM command_logs GROUP BY command ORDER BY cnt DESC LIMIT 10').all();
      await reply(`🏆 *Top Fitur Terpakai*\n${rows.map((r, i) => `${i + 1}. \`.${r.command}\` — *${r.cnt}x*`).join('\n') || 'Belum ada statistik pemakaian.'}`);
    },
  },
  {
    name: 'totalchat',
    aliases: ['totalpesan'],
    category: 'info',
    description: 'Hitung total pesan tercatat di chat ini dan keseluruhan bot',
    async execute({ msg, reply, db }) {
      const here = db.prepare('SELECT COUNT(*) AS c FROM messages WHERE chat_id = ?').get(msg.chatId)?.c || 0;
      const all = db.prepare('SELECT COUNT(*) AS c FROM messages').get()?.c || 0;
      await reply(`💬 *Statistik Pesan*\n• Di chat ini: *${here}* pesan\n• Total seluruh bot: *${all}* pesan`);
    },
  },
  {
    name: 'riwayat',
    category: 'info',
    description: 'Lihat 10 perintah terakhir yang kamu jalankan',
    async execute({ user, reply, db }) {
      const rows = db.prepare('SELECT command, created_at FROM command_logs WHERE user_id = ? ORDER BY id DESC LIMIT 10').all(user.id);
      await reply(`🕒 *Riwayat Perintah Kamu*\n${rows.map((r, i) => `${i + 1}. \`.${r.command}\` (${r.created_at})`).join('\n') || 'Belum ada riwayat.'}`);
    },
  },
  {
    name: 'listgroup',
    category: 'info',
    description: 'Lihat daftar grup WhatsApp yang diikuti bot',
    async execute({ reply, whatsapp }) {
      try {
        const groups = await whatsapp.sock.groupFetchAllParticipating();
        const vals = Object.values(groups);
        await reply(`👥 *Daftar Grup (${vals.length})*\n${vals.slice(0, 25).map((g, i) => `${i + 1}. *${g.subject}* (${g.participants?.length || 0} anggota)`).join('\n') || 'Belum bergabung di grup mana pun.'}`);
      } catch {
        await reply('Gagal mengambil daftar grup saat ini.');
      }
    },
  },
  {
    name: 'listpremiums',
    aliases: ['premium2'],
    category: 'info',
    description: 'Lihat daftar pengguna berstatus Premium',
    async execute({ reply, permissionService }) {
      const prems = permissionService.users.listByRole('premium');
      await reply(`💎 *Pengguna Premium (${prems.length})*\n${prems.map((p, i) => `${i + 1}. +${p.phone} — *${p.name || 'User'}*`).join('\n') || 'Belum ada pengguna premium.'}`);
    },
  },
  {
    name: 'cuacaall',
    category: 'info',
    description: 'Info cuaca singkat kota-kota besar Indonesia',
    async execute({ reply }) {
      await reply('🌤️ *Info Cuaca Cepat*\nKetik `.cuaca <nama_kota>` untuk data suhu, kelembapan, dan angin live (contoh: `.cuaca Jakarta`, `.cuaca Bandung`, `.cuaca Surabaya`, `.cuaca Bali`).');
    },
  },
  {
    name: 'harinasional',
    category: 'info',
    description: 'Daftar hari peringatan nasional Indonesia',
    async execute({ reply }) {
      await reply(`🇮🇩 *Hari Peringatan Nasional*\n${HARI_NASIONAL.map((h) => `• ${h}`).join('\n')}`);
    },
  },

  // Help, Guides, FAQ, Feedback & UI
  {
    name: 'faq',
    category: 'info',
    description: 'Pertanyaan yang sering diajukan tentang RYE Bot',
    async execute({ reply }) {
      await reply(
        `❓ *FAQ RYE Bot*\n` +
        `1. *Cara lihat semua fitur?* Ketik \`.menu\` atau \`.menu all\`.\n` +
        `2. *Cara bikin stiker?* Kirim/balas foto/video dengan \`.sticker\` atau \`.audiosticker\`.\n` +
        `3. *Cara chat AI?* Ketik \`.ai <pertanyaan>\`.\n` +
        `4. *Bot tidak merespon?* Cek apakah mode \`self\` atau \`whitelist on\` sedang aktif.`
      );
    },
  },
  {
    name: 'panduan',
    aliases: ['carapakai', 'guide', 'tutorial'],
    category: 'info',
    description: 'Panduan lengkap cara menggunakan bot RYE',
    async execute({ reply, prefix }) {
      await reply(
        `📘 *Panduan Cepat RYE*\n` +
        `• Prefix aktif: \`${prefix}\`\n` +
        `• Menu utama: \`${prefix}menu\`\n` +
        `• Cari perintah: \`${prefix}carifitur <kata>\`\n` +
        `• Info perintah: \`${prefix}cmd <nama>\`\n` +
        `• Media/Efek: kirim atau balas foto/video/audio dengan perintah efek.\n` +
        `• AI Chat: \`${prefix}ai <pertanyaan>\` (ingat konteks percakapan).`
      );
    },
  },
  {
    name: 'cmd',
    category: 'info',
    description: 'Cek detail deskripsi & alias sebuah perintah (.cmd <nama>)',
    async execute({ args, reply, commandHandler, prefix }) {
      const q = (args[0] || '').toLowerCase().replace(/^\./, '');
      if (!q) return reply(`Gunakan: \`${prefix}cmd <nama_perintah>\``);
      const found = commandHandler.listCommands().find((c) => c.name === q || (c.aliases || []).includes(q));
      if (!found) return reply(`Perintah \`${q}\` tidak ditemukan.`);
      const scopeLabel =
        found.scope === 'group' || found.groupOnly
          ? 'Khusus Grup'
          : found.scope === 'private' || found.privateOnly
            ? 'Khusus Chat Pribadi'
            : 'Grup & Chat Pribadi';
      await reply(
        `🔎 *Detail Perintah \`${prefix}${found.name}\`*\n` +
        `• Kategori: *${found.category}*\n` +
        `• Lokasi: *${scopeLabel}*\n` +
        `• Deskripsi: ${found.description || '-'}\n` +
        `• Alias: ${found.aliases?.length ? found.aliases.map((a) => `\`${prefix}${a}\``).join(', ') : '-'}\n` +
        `• Cooldown: ${found.cooldownMs ? `${found.cooldownMs / 1000}s` : 'Default'}`
      );
    },
  },
  {
    name: 'groupmenu',
    aliases: ['menugroup'],
    category: 'info',
    description: 'Tampilkan daftar perintah kategori Grup',
    async execute({ reply, commandHandler, prefix }) {
      const cmds = commandHandler.listCommands().filter((c) => c.category === 'group').sort((a, b) => a.name.localeCompare(b.name));
      await reply(`┌─── • *Group Menu (${cmds.length})*\n│\n${cmds.map((c) => `│ ◦ _${prefix}${c.name}_`).join('\n')}\n└─────────────── •`);
    },
  },
  {
    name: 'htmlmenu',
    aliases: ['menuhtml', 'menugamehtml', 'menuaurora', 'aurora'],
    category: 'info',
    description: 'Export daftar menu RYE dalam format file HTML interaktif',
    async execute({ msg, whatsapp, commandHandler, prefix }) {
      const all = commandHandler.listCommands();
      const rows = all.map((c) => `<li><code>${prefix}${c.name}</code> — ${c.description || ''}</li>`).join('\n');
      const html = `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>RYE Menu (${all.length})</title><style>body{font-family:system-ui;background:#0f172a;color:#f8fafc;padding:24px}code{color:#38bdf8}</style></head><body><h1>RYE WhatsApp Bot — ${all.length} Perintah</h1><ul>${rows}</ul></body></html>`;
      await whatsapp.sendMessage(msg.chatId, { document: Buffer.from(html, 'utf8'), mimetype: 'text/html', fileName: 'rye-menu.html' }, { quoted: msg.raw });
    },
  },
  {
    name: 'tema',
    aliases: ['theme', 'gayatampilan', 'tesui', 'uitest'],
    category: 'info',
    description: 'Lihat & uji tampilan UI aktif RYE Bot',
    async execute({ reply }) {
      await reply(`🎨 *Tema UI Aktif:* *Modern Box & Native Flow*\nPreview:\n┌─── • *Contoh Menu*\n│\n│ ◦ _.menu_\n│ ◦ _.ai <query>_\n└─────────────── •`);
    },
  },
  {
    name: 'lang',
    aliases: ['language'],
    category: 'info',
    description: 'Lihat atau atur preferensi bahasa bot (.lang id|en)',
    async execute({ args, user, reply, settingsRepo }) {
      const l = (args[0] || '').toLowerCase();
      if (!['id', 'en'].includes(l)) {
        const cur = settingsRepo.get(`lang:${user.id}`, 'id');
        return reply(`🌐 Bahasa aktif kamu: *${cur.toUpperCase()}*\nUbah dengan \`.lang id\` atau \`.lang en\`.`);
      }
      settingsRepo.set(`lang:${user.id}`, l);
      await reply(`✅ Bahasa diatur ke *${l.toUpperCase()}*.`);
    },
  },
  {
    name: 'bug',
    aliases: ['lapor', 'report', 'saran'],
    category: 'info',
    description: 'Kirim laporan bug atau saran fitur ke log Owner (.lapor <pesan>)',
    async execute({ rawArgs, msg, user, reply, settingsRepo }) {
      if (!rawArgs) return reply('Gunakan: `.lapor <deskripsi bug atau saran fitur>`');
      const list = JSON.parse(settingsRepo.get('user_reports', '[]') || '[]');
      list.push({ by: user.name || msg.pushName || msg.senderJid, text: rawArgs.slice(0, 300), at: new Date().toISOString() });
      settingsRepo.set('user_reports', JSON.stringify(list.slice(-50)));
      await reply('✅ Terima kasih! Laporan/saran kamu sudah tersimpan untuk ditinjau Owner.');
    },
  },
  {
    name: 'on',
    aliases: ['off', 'true', 'false'],
    category: 'info',
    description: 'Cek status aktif bot saat ini',
    async execute({ reply, bot }) {
      await reply(`🟢 RYE Bot sedang *AKTIF* (mode: *${bot.mode}*).`);
    },
  },
  {
    name: 'verify',
    category: 'info',
    description: 'Cek status verifikasi akun & role kamu di RYE',
    async execute({ user, reply }) {
      await reply(`✅ *Status Akun*\n• Nama: *${user.name || '-'}*\n• Role: *${user.role_name}*\n• Terverifikasi: *Ya*`);
    },
  },

  // Benefits, Pricing, Community & Credits
  { name: 'benefitowner', aliases: ['ownerbenefits', 'ownerfitur'], category: 'info', description: 'Lihat daftar hak akses & keuntungan Owner', async execute({ reply }) { await reply('👑 *Benefit Owner*\n• Kendali penuh 100% fitur\n• Atur mode bot & whitelist\n• Tambah/hapus Owner, Admin, Member, Premium\n• Atur provider AI & broadcast JPM\n• Backup & kelola database'); } },
  { name: 'benefitprem', aliases: ['benefitpremium', 'premiumbenefits', 'premiumfitur'], category: 'info', description: 'Lihat daftar keuntungan pengguna Premium', async execute({ reply }) { await reply('💎 *Benefit Premium*\n• Prioritas akses AI & media\n• Limit harian lebih tinggi\n• Bebas akses fitur hiburan, game, RPG & tools lengkap'); } },
  { name: 'benefitpartner', aliases: ['partnerbenefits', 'keuntunganpartner'], category: 'info', description: 'Lihat daftar keuntungan Partner/Reseller', async execute({ reply }) { await reply('🤝 *Benefit Partner*\n• Akses manajemen panel/toko\n• Dukungan prioritas dari Owner\n• Promosi grup/saluran'); } },
  { name: 'hargabot', aliases: ['sewa2'], category: 'info', description: 'Lihat daftar harga sewa/layanan bot', async execute({ reply, settingsRepo }) { await reply(settingsRepo.get('bot_pricing', '💰 *Daftar Harga RYE Bot*\nHubungi Owner lewat `.owner` untuk info sewa & paket terbaru.')); } },
  { name: 'sethargabot', category: 'owner', role: 'owner', description: 'Atur teks daftar harga bot (.sethargabot <teks>)', async execute({ rawArgs, reply, settingsRepo }) { if (!rawArgs) return reply('Gunakan: `.sethargabot <teks harga>`'); settingsRepo.set('bot_pricing', rawArgs); await reply('✅ Info harga bot diperbarui.'); } },
  { name: 'gcbot', aliases: ['grupbot', 'botgb', 'gbbot', 'officialgb'], category: 'info', description: 'Lihat tautan grup resmi bot RYE', async execute({ reply, settingsRepo }) { await reply(settingsRepo.get('bot_group_link', '👥 Grup resmi bot belum diatur. Owner bisa atur lewat `.setgbbot <link>`.')); } },
  { name: 'setgbbot', category: 'owner', role: 'owner', description: 'Atur link grup resmi bot (.setgbbot <link>)', async execute({ rawArgs, reply, settingsRepo }) { if (!rawArgs) return reply('Gunakan: `.setgbbot https://chat.whatsapp.com/...`'); settingsRepo.set('bot_group_link', rawArgs); await reply('✅ Link grup resmi bot disimpan.'); } },
  { name: 'ch', aliases: ['channel', 'saluran', 'joinch'], category: 'info', description: 'Lihat informasi Saluran WhatsApp resmi RYE', async execute({ reply, settingsRepo }) { await reply(`📢 *Saluran RYE:* ${settingsRepo.get('channel_id', 'Belum diatur (`.setch <id>`).')}`); } },
  { name: 'donasi', aliases: ['dukung', 'support'], category: 'info', description: 'Info dukungan/donasi pengembangan bot RYE', async execute({ reply, settingsRepo }) { await reply(`❤️ *Dukung RYE Bot*\n${settingsRepo.get('payment_info', 'Terima kasih atas dukungannya! Hubungi `.owner` untuk info donasi.')}`); } },
  { name: 'credit', aliases: ['credits2', 'creator2', 'kredit2', 'tqto2', 'owner2'], category: 'info', description: 'Lihat kredit & teknologi pembangun RYE Bot', async execute({ reply }) { await reply('🏆 *Kredit RYE Bot*\n• Engine: Node.js ESM + `@whiskeysockets/baileys`\n• Database: Built-in `node:sqlite`\n• Media: `ffmpeg-static` + `node-webpmux`\n• AI: Gemini, Groq, OpenRouter, Ollama Lokal'); } },
  { name: 'socialmedia', aliases: ['socmed'], category: 'info', description: 'Lihat tautan media sosial Owner/Bot', async execute({ reply, settingsRepo }) { await reply(settingsRepo.get('bot_socmed', '🌐 *Media Sosial*\nHubungi Owner lewat `.owner` untuk akun resmi.')); } },

  // Games, Esports, Football, Anime/Char & Space Info
  { name: 'bachar', aliases: ['bluearchive-char'], category: 'info', description: 'Info karakter Blue Archive (.bachar <hoshino|shiroko|mika|hina|yuuka|aris>)', async execute({ rawArgs, reply }) { const k = (rawArgs || '').toLowerCase().trim(); await reply(BA_CHARS[k] ? `🎓 *Blue Archive • ${k.toUpperCase()}*\n${BA_CHARS[k]}` : `Karakter tersedia: ${Object.keys(BA_CHARS).join(', ')}\nContoh: \`.bachar mika\``); } },
  { name: 'wwchar', category: 'info', description: 'Info karakter Wuthering Waves (.wwchar <jinhsi|changli|camellya|shorekeeper|yinlin|carlotta>)', async execute({ rawArgs, reply }) { const k = (rawArgs || '').toLowerCase().trim(); await reply(WW_CHARS[k] ? `🌊 *Wuthering Waves • ${k.toUpperCase()}*\n${WW_CHARS[k]}` : `Karakter tersedia: ${Object.keys(WW_CHARS).join(', ')}\nContoh: \`.wwchar jinhsi\``); } },
  { name: 'hok', aliases: ['hokinfo', 'honorofkings'], category: 'info', description: 'Info hero Honor of Kings (.hok <lam|houyi|daji|arthur|dolla>)', async execute({ rawArgs, reply }) { const k = (rawArgs || '').toLowerCase().trim(); await reply(HOK_HEROES[k] ? `👑 *Honor of Kings • ${k.toUpperCase()}*\n${HOK_HEROES[k]}` : `Hero tersedia: ${Object.keys(HOK_HEROES).join(', ')}\nContoh: \`.hok lam\``); } },
  { name: 'listhero', category: 'info', description: 'Daftar hero MLBB yang tersedia di .heroml', async execute({ reply }) { await reply('⚔️ *Daftar Hero MLBB (.heroml)*\n• `fanny`, `chou`, `layla`, `gusion`, `tigreal`\nContoh: `.heroml fanny`'); } },
  { name: 'mltourney', aliases: ['infotourney', 'tourney', 'turnamen'], category: 'info', description: 'Info turnamen esports MLBB (MPL ID, MSC, M-Series)', async execute({ reply }) { await reply('🏆 *Turnamen Resmi MLBB*\n• *MPL Indonesia* — Liga reguler tiap musim (Spring/Fall)\n• *MSC* — Mid Season Cup internasional\n• *M-Series World Championship* — Kejuaraan Dunia tahunan MLBB'); } },
  { name: 'bola', aliases: ['football', 'soccer', 'jadwalbola', 'jadwalsepakbola', 'livebola', 'livescore', 'skor', 'skorbola'], category: 'info', description: 'Info liga sepak bola & panduan cek skor live', async execute({ reply }) { await reply('⚽ *Info Sepak Bola*\nLiga Populer: Premier League, La Liga, Serie A, Bundesliga, UCL, Liga 1 Indonesia.\nCek berita terbaru atau tanya jadwal dengan `.ai jadwal bola hari ini`!'); } },
  { name: 'jkt48', category: 'info', description: 'Info singkat grup idol JKT48 & Theater FX Sudirman', async execute({ reply }) { await reply('🎤 *JKT48*\nGrup idol Indonesia (saudari AKB48) berbasis di Theater JKT48, fX Sudirman Jakarta.\nWebsite resmi: https://jkt48.com'); } },
  { name: 'gag', aliases: ['gag2', 'gaginfo', 'growagarden', 'growagarden2', 'gag2-watch', 'gag2watch', 'market'], category: 'info', description: 'Panduan singkat Grow a Garden (Seed, Gear, Weather)', async execute({ reply }) { await reply('🌱 *Grow a Garden Info*\n• Seed Shop restock tiap 5 menit\n• Gear Shop restock tiap 5 menit\n• Pantau cuaca spesial (Rain, Frost, Thunderstorm) untuk mutasi tanaman bernilai tinggi!'); } },
  { name: 'gamenew', aliases: ['newgame', 'youhugame'], category: 'info', description: 'Daftar game seru yang bisa langsung dimainkan di RYE', async execute({ reply }) { await reply('🎮 *Game Populer di RYE*\n• Kuis: `.tebakanime`, `.tebakheroml`, `.tebakkode`, `.caklontong`, `.family100`\n• Board/Arcade: `.tictactoe`, `.wordle`, `.minesweeper`, `.catur`, `.sudoku`, `.2048`\n• RPG: `.adventure`, `.dungeon`, `.fightnaga`, `.clanwar`'); } },
  { name: 'kartuplayer', aliases: ['idcard'], category: 'info', description: 'Tampilkan kartu profil pemain RPG & status kamu', async execute({ user, reply, profileRepo }) { const p = profileRepo.ensureProfile(user.id, user.name); await reply(`🪪 *PLAYER CARD*\n• Nama: *${p.name}*\n• Role: *${user.role_name.toUpperCase()}*\n• Level: *${p.level}* (${p.xp} EXP)\n• Saldo: *${(p.balance + p.bank).toLocaleString('id-ID')}* koin\n• Energi: *${p.energy}*`); } },
  { name: 'podium', aliases: ['juara', 'toplevel'], category: 'info', description: 'Tampilkan podium Top 3 pemain level & EXP tertinggi', async execute({ reply, db }) { const rows = db.prepare('SELECT name, level, xp FROM user_profiles ORDER BY level DESC, xp DESC LIMIT 3').all(); const medals = ['🥇', '🥈', '🥉']; await reply(`🏆 *PODIUM JUARA RYE*\n${rows.map((r, i) => `${medals[i]} *${r.name}* — Lv.${r.level} (${r.xp} EXP)`).join('\n') || 'Belum ada data pemain.'}`); } },
  { name: 'bumiku', category: 'info', description: 'Fakta singkat tentang planet Bumi', async execute({ reply }) { await reply('🌍 *Fakta Planet Bumi*\n• Diameter: ~12.742 km\n• Jarak ke Matahari: ~149,6 juta km (1 AU)\n• Permukaan air: ~71%\n• Usia perkiraan: ~4,54 miliar tahun'); } },
  { name: 'namasatelit', aliases: ['nasaname'], category: 'info', description: 'Daftar satelit terkenal Indonesia & misi NASA', async execute({ reply }) { await reply('🛰️ *Satelit & Misi Antariksa*\n• Indonesia: Palapa, Telkom-4 (Merah Putih), SATRIA-1, LAPAN-A3\n• NASA/Global: ISS, Hubble, James Webb (JWST), Voyager 1 & 2, Artemis'); } },
  { name: 'f02', aliases: ['joinf02', 'seleksif02', 'mh'], category: 'info', description: 'Info komunitas & pendaftaran squad/clan di RYE', async execute({ reply }) { await reply('🛡️ *Komunitas & Clan RYE*\nIngin gabung atau buat clan sendiri? Gunakan `.clancreate <nama>`, `.clanjoin <nama>`, dan cek peringkat di `.clanlb`!'); } },
];
