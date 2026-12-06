function getRpgProfile(settingsRepo, jid) {
  const raw = settingsRepo.get(`rpg:${jid}`);
  if (raw) {
    try {
      return JSON.parse(raw);
    } catch {
      // fallback to default profile
    }
  }
  return { level: 1, exp: 0, hp: 100, maxHp: 100, coins: 50 };
}

function saveRpgProfile(settingsRepo, jid, profile) {
  settingsRepo.set(`rpg:${jid}`, JSON.stringify(profile));
}

export const plugins = [
  {
    name: 'rpg',
    category: 'games',
    permission: 'game.play',
    description: 'Lihat status karakter RPG Anda (.rpg, .hunt, .heal)',
    async execute({ msg, reply, settingsRepo }) {
      const p = getRpgProfile(settingsRepo, msg.senderJid);
      const nextExp = p.level * 100;
      await reply(
        `*Profil RPG*\nLevel: ${p.level}\nEXP: ${p.exp}/${nextExp}\nHP: ${p.hp}/${p.maxHp}\nKoin: ${p.coins}`
      );
    },
  },
  {
    name: 'hunt',
    category: 'games',
    permission: 'game.play',
    description: 'Berburu monster RPG untuk mendapatkan EXP dan koin',
    cooldownMs: 5000,
    async execute({ msg, reply, settingsRepo }) {
      const p = getRpgProfile(settingsRepo, msg.senderJid);
      if (p.hp <= 15) {
        await reply('HP terlalu rendah! Gunakan `.heal` terlebih dahulu.');
        return;
      }

      const gainedExp = 25 + Math.floor(Math.random() * 25);
      const gainedCoins = 15 + Math.floor(Math.random() * 20);
      const damage = 10 + Math.floor(Math.random() * 15);

      p.exp += gainedExp;
      p.coins += gainedCoins;
      p.hp = Math.max(1, p.hp - damage);

      let levelUpMsg = '';
      while (p.exp >= p.level * 100) {
        p.exp -= p.level * 100;
        p.level += 1;
        p.maxHp += 20;
        p.hp = p.maxHp;
        levelUpMsg = `\nNaik ke *Level ${p.level}*!`;
      }

      saveRpgProfile(settingsRepo, msg.senderJid, p);
      await reply(
        `Berburu berhasil!\n+${gainedExp} EXP | +${gainedCoins} Koin | -${damage} HP\nSisa HP: ${p.hp}/${p.maxHp}${levelUpMsg}`
      );
    },
  },
  {
    name: 'heal',
    category: 'games',
    permission: 'game.play',
    description: 'Pulihkan HP karakter RPG (biaya 10 koin)',
    async execute({ msg, reply, settingsRepo }) {
      const p = getRpgProfile(settingsRepo, msg.senderJid);
      if (p.hp >= p.maxHp) {
        await reply('HP Anda sudah penuh.');
        return;
      }
      if (p.coins < 10) {
        await reply('Koin tidak cukup (butuh 10 koin).');
        return;
      }
      p.coins -= 10;
      p.hp = p.maxHp;
      saveRpgProfile(settingsRepo, msg.senderJid, p);
      await reply(`HP dipulihkan menjadi ${p.hp}/${p.maxHp}. Sisa koin: ${p.coins}.`);
    },
  },
];
