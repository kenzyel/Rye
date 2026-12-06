const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

function addItem(db, userId, itemKey, delta) {
  db.prepare(
    `INSERT INTO rpg_inventories (user_id, item_key, quantity)
     VALUES (?, ?, ?)
     ON CONFLICT(user_id, item_key) DO UPDATE SET quantity = MAX(0, quantity + excluded.quantity)`
  ).run(userId, itemKey, delta);
}

const ITEM_PRICES = {
  batu: 10, besi: 25, emas: 80, berlian: 200,
  ikan: 18, salmon: 45, kayu: 15, gandum: 20,
  daging: 30, roti: 40, potion: 15, sampah: 8,
};

const SIMPLE_JOBS = [
  { name: 'adventure', aliases: ['adv', 'petualangan'], minCoin: 40, maxCoin: 120, xp: 35, item: 'emas', msg: 'Kamu menjelajahi hutan kuno dan menemukan harta karun!' },
  { name: 'mine', aliases: ['mining', 'tambang'], minCoin: 25, maxCoin: 85, xp: 25, item: 'besi', msg: 'Kamu menambang di gua dalam dan dapat bijih berharga!' },
  { name: 'fishing', aliases: ['mancing', 'fish'], minCoin: 20, maxCoin: 70, xp: 20, item: 'ikan', msg: 'Kamu memancing di danau dan menarik ikan segar!' },
  { name: 'farm', aliases: ['berkebun', 'tani'], minCoin: 20, maxCoin: 65, xp: 20, item: 'gandum', msg: 'Panen ladangmu hari ini melimpah!' },
  { name: 'woodcut', aliases: ['nebang', 'chop'], minCoin: 18, maxCoin: 60, xp: 18, item: 'kayu', msg: 'Kamu menebang kayu berkualitas di hutan!' },
  { name: 'scavenge', aliases: ['mulung'], minCoin: 10, maxCoin: 45, xp: 12, item: 'sampah', msg: 'Kamu mengumpulkan barang bekas yang masih bernilai jual!' },
  { name: 'beg', aliases: ['ngemis'], minCoin: 5, maxCoin: 30, xp: 5, item: null, msg: 'Seseorang yang baik hati memberimu sedikit koin.' },
  { name: 'ojek', aliases: ['ngojek', 'ojol'], minCoin: 30, maxCoin: 90, xp: 22, item: null, msg: 'Orderan ojek online ramai hari ini!' },
  { name: 'kurir', aliases: ['antar'], minCoin: 28, maxCoin: 85, xp: 20, item: null, msg: 'Semua paket berhasil diantar tepat waktu!' },
  { name: 'koding', aliases: ['freelance'], minCoin: 50, maxCoin: 150, xp: 40, item: null, msg: 'Proyek coding klien selesai tanpa bug!' },
  { name: 'nguli', aliases: ['tukang'], minCoin: 35, maxCoin: 95, xp: 25, item: 'batu', msg: 'Kerja proyek bangunan hari ini dibayar tunai!' },
  { name: 'ngamen', aliases: ['nyanyi'], minCoin: 15, maxCoin: 55, xp: 15, item: null, msg: 'Suaramu merdu, penonton memberi saweran!' },
  { name: 'nyapu', aliases: ['cleaning'], minCoin: 15, maxCoin: 45, xp: 12, item: null, msg: 'Lingkungan jadi bersih, upah kebersihan cair!' },
  { name: 'parkir', aliases: ['markir', 'kangparkir'], minCoin: 12, maxCoin: 50, xp: 10, item: null, msg: 'Terus bang, kiri dikit... dapet uang parkir!' },
  { name: 'masak', aliases: ['cook', 'chef'], minCoin: 25, maxCoin: 75, xp: 22, item: 'roti', msg: 'Masakanmu laris manis di warung!' },
  { name: 'dungeon', aliases: ['expedition'], minCoin: 70, maxCoin: 180, xp: 55, item: 'berlian', msg: 'Kamu menaklukkan lantai dungeon dan merebut peti loot!' },
  { name: 'boss', aliases: ['bossbattle', 'raidboss'], minCoin: 90, maxCoin: 220, xp: 70, item: 'emas', msg: 'Boss raksasa berhasil ditumbangkan!' },
  { name: 'quest', aliases: ['misi', 'mission'], minCoin: 45, maxCoin: 110, xp: 35, item: null, msg: 'Misi harian dari papan guild selesai!' },
  { name: 'train', aliases: ['latihan', 'workout'], minCoin: 10, maxCoin: 30, xp: 45, item: null, msg: 'Latihan fisik meningkatkan EXP dan ketangguhanmu!' },
  { name: 'meditation', aliases: ['meditasi'], minCoin: 5, maxCoin: 20, xp: 30, item: null, msg: 'Pikiranmu tenang, energi pulih kembali.' },
];

export const plugins = [
  ...SIMPLE_JOBS.map((job) => ({
    name: job.name,
    aliases: job.aliases || [],
    category: 'rpg',
    permission: 'game.play',
    cooldownMs: 15000,
    description: `Aktivitas RPG ${job.name} untuk dapat koin, EXP & item`,
    async execute({ user, reply, profileRepo, db }) {
      profileRepo.ensureProfile(user.id, user.name);
      const coin = rand(job.minCoin, job.maxCoin);
      profileRepo.addStats(user.id, { balance: coin, xp: job.xp, energy: -5 });
      let itemText = '';
      if (job.item) {
        const qty = rand(1, 2);
        addItem(db, user.id, job.item, qty);
        itemText = `\n• Item: +${qty} ${job.item}`;
      }
      await reply(`*RPG • ${job.name.toUpperCase()}*\n${job.msg}\n• Koin: +${coin}\n• EXP: +${job.xp}${itemText}`);
    },
  })),
  {
    name: 'crime',
    aliases: ['curi'],
    category: 'rpg',
    permission: 'game.play',
    cooldownMs: 25000,
    description: 'Misi berisiko tinggi (bisa untung besar atau kena denda)',
    async execute({ user, reply, profileRepo }) {
      profileRepo.ensureProfile(user.id, user.name);
      if (Math.random() < 0.55) {
        const gain = rand(80, 200);
        profileRepo.addStats(user.id, { balance: gain, xp: 30 });
        return reply(`*RPG • CRIME*\nBerhasil lolos! Kamu mendapatkan *+${gain}* koin.`);
      }
      const fine = rand(30, 80);
      profileRepo.addStats(user.id, { balance: -fine });
      await reply(`*RPG • CRIME*\nKetahuan patroli! Kamu didenda *-${fine}* koin.`);
    },
  },
  {
    name: 'rob',
    aliases: ['rampok'],
    category: 'rpg',
    permission: 'game.play',
    cooldownMs: 30000,
    description: 'Simulasi copet NPC di pasar RPG (bisa gagal)',
    async execute({ user, reply, profileRepo }) {
      profileRepo.ensureProfile(user.id, user.name);
      if (Math.random() < 0.5) {
        const gain = rand(60, 160);
        profileRepo.addStats(user.id, { balance: gain, xp: 25 });
        return reply(`*RPG • ROB*\nBerhasil mengantongi *+${gain}* koin dari bandit pasar!`);
      }
      const fine = rand(25, 70);
      profileRepo.addStats(user.id, { balance: -fine });
      await reply(`*RPG • ROB*\nGagal! Kamu kehilangan *-${fine}* koin saat kabur.`);
    },
  },
  {
    name: 'duel',
    aliases: ['pvp', 'fight'],
    category: 'rpg',
    permission: 'game.play',
    cooldownMs: 15000,
    description: 'Duel arena melawan penantang (.duel [nama_lawan])',
    async execute({ rawArgs, user, reply, profileRepo }) {
      profileRepo.ensureProfile(user.id, user.name);
      const foe = rawArgs || 'Ksatria Bayangan';
      const win = Math.random() < 0.6;
      if (win) {
        const prize = rand(50, 130);
        profileRepo.addStats(user.id, { balance: prize, xp: 40 });
        return reply(`*ARENA DUEL*\n⚔️ *${user.name}* menang melawan *${foe}*!\nHadiah: *+${prize}* koin & +40 EXP.`);
      }
      await reply(`*ARENA DUEL*\n💥 *${user.name}* kalah tipis dari *${foe}*. Latihan lagi dengan \`.train\`!`);
    },
  },
  {
    name: 'craft',
    aliases: ['forge'],
    category: 'rpg',
    permission: 'game.play',
    cooldownMs: 10000,
    description: 'Rakit 2 kayu + 1 besi jadi 1 potion (.craft)',
    async execute({ user, reply, db }) {
      const kayu = db.prepare('SELECT quantity FROM rpg_inventories WHERE user_id = ? AND item_key = ?').get(user.id, 'kayu')?.quantity || 0;
      const besi = db.prepare('SELECT quantity FROM rpg_inventories WHERE user_id = ? AND item_key = ?').get(user.id, 'besi')?.quantity || 0;
      if (kayu < 2 || besi < 1) {
        return reply(`Bahan belum cukup! Butuh *2 kayu* (punya ${kayu}) & *1 besi* (punya ${besi}).`);
      }
      addItem(db, user.id, 'kayu', -2);
      addItem(db, user.id, 'besi', -1);
      addItem(db, user.id, 'potion', 1);
      await reply('*CRAFTING BERHASIL*\n2 kayu + 1 besi → *+1 potion*!');
    },
  },
  {
    name: 'rest',
    aliases: ['istirahat'],
    category: 'rpg',
    permission: 'game.play',
    cooldownMs: 20000,
    description: 'Istirahat untuk memulihkan +25 energi RPG',
    async execute({ user, reply, profileRepo }) {
      profileRepo.ensureProfile(user.id, user.name);
      const p = profileRepo.addStats(user.id, { energy: 25 });
      await reply(`*ISTIRAHAT*\nEnergi pulih +25! Energi sekarang: *${p.energy}*.`);
    },
  },
  {
    name: 'eat',
    aliases: ['makan'],
    category: 'rpg',
    permission: 'game.play',
    cooldownMs: 10000,
    description: 'Makan roti atau ikan dari tas untuk pulihkan +30 energi',
    async execute({ user, reply, profileRepo, db }) {
      const food = ['roti', 'ikan', 'daging'].find(
        (k) => (db.prepare('SELECT quantity FROM rpg_inventories WHERE user_id = ? AND item_key = ?').get(user.id, k)?.quantity || 0) > 0
      );
      if (!food) return reply('Kamu tidak punya makanan (`roti`/`ikan`/`daging`). Cari dulu lewat `.masak` atau `.fishing`!');
      addItem(db, user.id, food, -1);
      const p = profileRepo.addStats(user.id, { energy: 30 });
      await reply(`*MAKAN*\nKamu memakan 1 *${food}* → Energi +30 (Total: *${p.energy}*).`);
    },
  },
  {
    name: 'sell',
    aliases: ['jual'],
    category: 'rpg',
    permission: 'game.play',
    description: 'Jual item dari tas (.sell <nama_item> [jumlah])',
    async execute({ args, user, reply, profileRepo, db }) {
      const item = (args[0] || '').toLowerCase();
      const qty = Math.max(1, Number.parseInt(args[1] || '1', 10) || 1);
      if (!item || !ITEM_PRICES[item]) {
        return reply(`Item tidak dikenal. Daftar harga:\n${Object.entries(ITEM_PRICES).map(([k, v]) => `• ${k}: ${v} koin`).join('\n')}`);
      }
      const owned = db.prepare('SELECT quantity FROM rpg_inventories WHERE user_id = ? AND item_key = ?').get(user.id, item)?.quantity || 0;
      if (owned < qty) return reply(`Stok *${item}* tidak cukup (punya ${owned}).`);
      const earn = ITEM_PRICES[item] * qty;
      addItem(db, user.id, item, -qty);
      const p = profileRepo.addStats(user.id, { balance: earn });
      await reply(`Terjual *${qty} ${item}* seharga *${earn}* koin!\nDompet: *${p.balance}* koin.`);
    },
  },
  {
    name: 'sellall',
    aliases: ['jualsemua', 'quicksell'],
    category: 'rpg',
    permission: 'game.play',
    description: 'Jual semua item loot di tas sekaligus',
    async execute({ user, reply, profileRepo, db }) {
      const rows = db.prepare('SELECT item_key, quantity FROM rpg_inventories WHERE user_id = ? AND quantity > 0').all(user.id);
      let total = 0;
      let count = 0;
      for (const r of rows) {
        const price = ITEM_PRICES[r.item_key];
        if (!price) continue;
        total += price * r.quantity;
        count += r.quantity;
        addItem(db, user.id, r.item_key, -r.quantity);
      }
      if (count === 0) return reply('Tidak ada item yang bisa dijual di tasmu.');
      const p = profileRepo.addStats(user.id, { balance: total });
      await reply(`*SELL ALL*\nTerjual *${count}* item → *+${total}* koin!\nDompet sekarang: *${p.balance}* koin.`);
    },
  },
  {
    name: 'shoppet',
    aliases: ['petshop', 'tokopet'],
    category: 'rpg',
    permission: 'game.play',
    description: 'Lihat daftar harga item & pet RPG',
    async execute({ reply }) {
      const list = Object.entries(ITEM_PRICES).map(([k, v]) => `• *${k}* — Jual: ${v} koin`).join('\n');
      await reply(`*Pasar RPG RYE*\n${list}\n\nGunakan \`.sell <item> <jumlah>\`, \`.sellall\`, atau \`.petgacha\` untuk gacha pet!`);
    },
  },
  {
    name: 'cooldown',
    aliases: ['cekstamina'],
    category: 'rpg',
    permission: 'game.play',
    description: 'Cek status energi, EXP, dan level RPG kamu',
    async execute({ user, reply, profileRepo }) {
      const p = profileRepo.ensureProfile(user.id, user.name);
      await reply(`*Status RPG • ${p.name}*\n• Level: *${p.level}*\n• EXP: *${p.xp}*\n• Energi: *${p.energy}*\n• Dompet: *${p.balance}* koin | Bank: *${p.bank}* koin`);
    },
  },
];
