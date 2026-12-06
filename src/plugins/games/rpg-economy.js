const SHOP_ITEMS = {
  potion: { name: 'Health Potion', price: 30, sell: 15 },
  bait: { name: 'Umpan Pancing', price: 20, sell: 10 },
  pickaxe: { name: 'Pickaxe Besi', price: 120, sell: 60 },
  seed: { name: 'Bibit Tanaman', price: 25, sell: 12 },
};

function addItem(db, userId, itemKey, delta) {
  db.prepare(
    `INSERT INTO rpg_inventories (user_id, item_key, quantity)
     VALUES (?, ?, ?)
     ON CONFLICT(user_id, item_key) DO UPDATE SET quantity = MAX(0, quantity + excluded.quantity)`
  ).run(userId, itemKey, delta);
}

function getInventory(db, userId) {
  return db
    .prepare('SELECT item_key, quantity FROM rpg_inventories WHERE user_id = ? AND quantity > 0')
    .all(userId);
}

export const plugins = [
  {
    name: 'dompet',
    aliases: ['bal', 'balance', 'saldo', 'bank'],
    category: 'rpg',
    permission: 'game.play',
    description: 'Cek saldo dompet dan tabungan bank',
    async execute({ user, reply, profileRepo }) {
      const p = profileRepo.ensureProfile(user.id, user.name);
      await reply(`*Keuangan Anda*\nDompet: *${p.balance}* koin\nBank: *${p.bank}* koin`);
    },
  },
  {
    name: 'deposit',
    aliases: ['dep'],
    category: 'rpg',
    permission: 'game.play',
    description: 'Setor koin dari dompet ke bank (.deposit <jumlah>)',
    async execute({ args, user, reply, profileRepo }) {
      const amount = Number.parseInt(args[0], 10);
      const p = profileRepo.ensureProfile(user.id, user.name);
      if (Number.isNaN(amount) || amount <= 0 || p.balance < amount) {
        await reply(`Masukkan jumlah valid (saldo dompet: ${p.balance}).`);
        return;
      }
      const updated = profileRepo.addStats(user.id, { balance: -amount, bank: amount });
      await reply(`Setor *${amount}* koin berhasil! Dompet: ${updated.balance} | Bank: ${updated.bank}`);
    },
  },
  {
    name: 'withdraw',
    aliases: ['wd'],
    category: 'rpg',
    permission: 'game.play',
    description: 'Tarik koin dari bank ke dompet (.withdraw <jumlah>)',
    async execute({ args, user, reply, profileRepo }) {
      const amount = Number.parseInt(args[0], 10);
      const p = profileRepo.ensureProfile(user.id, user.name);
      if (Number.isNaN(amount) || amount <= 0 || p.bank < amount) {
        await reply(`Masukkan jumlah valid (saldo bank: ${p.bank}).`);
        return;
      }
      const updated = profileRepo.addStats(user.id, { balance: amount, bank: -amount });
      await reply(`Tarik *${amount}* koin berhasil! Dompet: ${updated.balance} | Bank: ${updated.bank}`);
    },
  },
  {
    name: 'daily',
    aliases: ['harian', 'claim'],
    category: 'rpg',
    permission: 'game.play',
    description: 'Klaim hadiah harian (+150 koin, +50 EXP)',
    async execute({ user, reply, profileRepo }) {
      const today = new Date().toISOString().slice(0, 10);
      const p = profileRepo.ensureProfile(user.id, user.name);
      if (p.last_daily === today) {
        await reply('Hadiah harian hari ini sudah diklaim. Kembali lagi besok!');
        return;
      }
      profileRepo.setClaimDate(user.id, 'daily', today);
      const updated = profileRepo.addStats(user.id, { balance: 150, exp: 50, energyDelta: 20 });
      await reply(`Klaim harian berhasil! +150 koin, +50 EXP, +20 energi.\nSaldo: *${updated.balance}*`);
    },
  },
  {
    name: 'work',
    aliases: ['kerja', 'mining', 'tambang', 'mancing', 'fishing', 'berkebun'],
    category: 'rpg',
    permission: 'game.play',
    cooldownMs: 5000,
    description: 'Bekerja/menambang/memancing untuk mendapatkan koin & EXP',
    async execute({ command, user, reply, profileRepo }) {
      const p = profileRepo.ensureProfile(user.id, user.name);
      if (p.energy < 10) {
        await reply('Energi tidak cukup (butuh 10 energi). Gunakan `.buyenergi` atau `.daily`.');
        return;
      }
      const earned = 35 + Math.floor(Math.random() * 45);
      const exp = 15 + Math.floor(Math.random() * 20);
      const updated = profileRepo.addStats(user.id, { balance: earned, exp, energyDelta: -10 });
      await reply(
        `Aktivitas *${command}* selesai!\n+${earned} koin | +${exp} EXP | -10 energi\nSaldo: *${updated.balance}* | Energi: ${updated.energy}`
      );
    },
  },
  {
    name: 'shop',
    category: 'rpg',
    permission: 'game.play',
    description: 'Lihat daftar item toko RPG',
    async execute({ reply }) {
      const lines = Object.entries(SHOP_ITEMS).map(
        ([k, v]) => `- \`${k}\` (${v.name}) — Beli: ${v.price} | Jual: ${v.sell}`
      );
      await reply(`*Toko RPG*\n${lines.join('\n')}\n\nBeli: \`.buy <item> [qty]\``);
    },
  },
  {
    name: 'buy',
    category: 'rpg',
    permission: 'game.play',
    description: 'Beli item dari toko RPG (.buy <item> [qty])',
    async execute({ args, user, reply, db, profileRepo }) {
      const key = args[0]?.toLowerCase();
      const qty = Math.max(1, Number.parseInt(args[1], 10) || 1);
      const item = SHOP_ITEMS[key];
      if (!item) {
        await reply(`Item tidak dikenal. Cek \`.shop\`.`);
        return;
      }
      const total = item.price * qty;
      const p = profileRepo.ensureProfile(user.id, user.name);
      if (p.balance < total) {
        await reply(`Koin tidak cukup (butuh ${total}, saldo: ${p.balance}).`);
        return;
      }
      profileRepo.addStats(user.id, { balance: -total });
      addItem(db, user.id, key, qty);
      await reply(`Berhasil membeli ${qty}x *${item.name}* seharga ${total} koin.`);
    },
  },
  {
    name: 'inv',
    aliases: ['inventory', 'tas'],
    category: 'rpg',
    permission: 'game.play',
    description: 'Lihat isi tas/inventory RPG Anda',
    async execute({ user, reply, db }) {
      const items = getInventory(db, user.id);
      if (items.length === 0) {
        await reply('Inventory Anda masih kosong. Beli item lewat `.shop`.');
        return;
      }
      const lines = items.map((i) => `- ${SHOP_ITEMS[i.item_key]?.name || i.item_key}: ${i.quantity}`);
      await reply(`*Inventory Anda*\n${lines.join('\n')}`);
    },
  },
  {
    name: 'clancreate',
    aliases: ['createclan', 'guildcreate'],
    category: 'rpg',
    permission: 'game.play',
    description: 'Buat clan baru (.clancreate <nama_clan>)',
    async execute({ rawArgs, msg, reply, db }) {
      const name = rawArgs?.trim();
      if (!name || name.length < 3) {
        await reply('Format: .clancreate <nama_clan_min_3_huruf>');
        return;
      }
      const existing = db.prepare('SELECT clan_id FROM clan_members WHERE user_jid = ?').get(msg.senderJid);
      if (existing) {
        await reply('Anda sudah tergabung di sebuah clan.');
        return;
      }
      const info = db
        .prepare('INSERT INTO clans (name, leader_jid) VALUES (?, ?)')
        .run(name, msg.senderJid);
      db.prepare("INSERT INTO clan_members (clan_id, user_jid, role) VALUES (?, ?, 'leader')").run(
        info.lastInsertRowid,
        msg.senderJid
      );
      await reply(`Clan *${name}* berhasil dibuat! Ajak teman dengan \`.clanjoin ${name}\`.`);
    },
  },
  {
    name: 'clanjoin',
    aliases: ['joinclan'],
    category: 'rpg',
    permission: 'game.play',
    description: 'Gabung ke clan yang sudah ada (.clanjoin <nama_clan>)',
    async execute({ rawArgs, msg, reply, db }) {
      const name = rawArgs?.trim();
      if (!name) {
        await reply('Format: .clanjoin <nama_clan>');
        return;
      }
      const clan = db.prepare('SELECT * FROM clans WHERE LOWER(name) = LOWER(?)').get(name);
      if (!clan) {
        await reply(`Clan '${name}' tidak ditemukan.`);
        return;
      }
      db.prepare('INSERT OR IGNORE INTO clan_members (clan_id, user_jid) VALUES (?, ?)').run(
        clan.id,
        msg.senderJid
      );
      await reply(`Berhasil bergabung ke clan *${clan.name}*!`);
    },
  },
  {
    name: 'claninfo',
    aliases: ['clan', 'myclan'],
    category: 'rpg',
    permission: 'game.play',
    description: 'Lihat info clan Anda saat ini',
    async execute({ msg, reply, db }) {
      const member = db
        .prepare(
          `SELECT c.*, cm.role FROM clan_members cm JOIN clans c ON c.id = cm.clan_id WHERE cm.user_jid = ?`
        )
        .get(msg.senderJid);
      if (!member) {
        await reply('Anda belum tergabung di clan mana pun. Buat dengan `.clancreate <nama>`.');
        return;
      }
      const cnt = db.prepare('SELECT COUNT(*) AS c FROM clan_members WHERE clan_id = ?').get(member.id)?.c || 1;
      await reply(`*Clan ${member.name}*\nLevel: ${member.level} | Anggota: ${cnt}\nPeran Anda: ${member.role}`);
    },
  },
];
