const PET_POOL = [
  { name: 'Kucing Oren', rarity: 'Common', bonus: '+5% koin' },
  { name: 'Rubah Salju', rarity: 'Rare', bonus: '+10% EXP' },
  { name: 'Elang Emas', rarity: 'Epic', bonus: '+15% koin' },
  { name: 'Naga Langit', rarity: 'Legendary', bonus: '+25% EXP & koin' },
];

export const plugins = [
  {
    name: 'transfer',
    aliases: ['tf', 'bagiuang'],
    category: 'rpg',
    permission: 'game.play',
    description: 'Transfer koin ke pengguna lain (.transfer <nomor> <jumlah>)',
    async execute({ args, user, reply, permissionService, profileRepo }) {
      const digits = String(args[0] || '').replace(/\D/g, '');
      const amount = Number.parseInt(args[1], 10);
      if (!digits || Number.isNaN(amount) || amount <= 0) {
        await reply('Format: .transfer <nomor_tujuan> <jumlah>');
        return;
      }
      const senderProfile = profileRepo.ensureProfile(user.id, user.name);
      if (senderProfile.balance < amount) {
        await reply(`Saldo tidak cukup (saldo Anda: ${senderProfile.balance}).`);
        return;
      }
      const targetUser = permissionService.ensureUser({ jid: `${digits}@s.whatsapp.net` });
      profileRepo.addStats(user.id, { balance: -amount });
      profileRepo.addStats(targetUser.id, { balance: amount });
      await reply(`Transfer *${amount}* koin ke ${targetUser.phone} berhasil!`);
    },
  },
  {
    name: 'petgacha',
    aliases: ['gachapet', 'pet'],
    category: 'rpg',
    permission: 'game.play',
    cooldownMs: 5000,
    description: 'Gacha pet peliharaan RPG (biaya 50 koin)',
    async execute({ user, msg, reply, profileRepo, settingsRepo }) {
      const p = profileRepo.ensureProfile(user.id, user.name);
      if (p.balance < 50) {
        await reply(`Koin tidak cukup untuk gacha pet (butuh 50 koin, saldo: ${p.balance}).`);
        return;
      }
      profileRepo.addStats(user.id, { balance: -50 });
      const roll = Math.random();
      const pet =
        roll < 0.08 ? PET_POOL[3] : roll < 0.25 ? PET_POOL[2] : roll < 0.55 ? PET_POOL[1] : PET_POOL[0];
      settingsRepo.set(`pet:${msg.senderJid}`, JSON.stringify(pet));
      await reply(
        `*Gacha Pet Berhasil!*\nAnda mendapatkan: *${pet.name}* [${pet.rarity}]\nBonus: ${pet.bonus}`
      );
    },
  },
  {
    name: 'mypet',
    aliases: ['petstatus', 'peliharaan'],
    category: 'rpg',
    permission: 'game.play',
    description: 'Lihat pet RPG yang sedang Anda miliki',
    async execute({ msg, reply, settingsRepo }) {
      const raw = settingsRepo.get(`pet:${msg.senderJid}`);
      if (!raw) {
        await reply('Anda belum memiliki pet. Coba `.petgacha` (50 koin).');
        return;
      }
      const pet = JSON.parse(raw);
      await reply(`*Pet Anda*\nNama: *${pet.name}*\nRarity: ${pet.rarity}\nBonus: ${pet.bonus}`);
    },
  },
];
