const SUIT_MAP = { batu: 'gunting', gunting: 'kertas', kertas: 'batu' };
const SLOT_ICONS = ['🍒', '🍋', '🍇', '🔔', '💎', '7️⃣'];

const TRIVIA_BANK = [
  { q: 'Planet terbesar di tata surya kita?', a: 'jupiter' },
  { q: 'Bahasa pemrograman yang berjalan di Node.js?', a: 'javascript' },
  { q: 'Ibu kota negara Jepang?', a: 'tokyo' },
  { q: 'Rumus kimia air adalah?', a: 'h2o' },
];

const ANAGRAM_WORDS = ['komputer', 'algoritma', 'database', 'indonesia', 'teknologi'];

export const plugins = [
  {
    name: 'suit',
    aliases: ['rps', 'janken'],
    category: 'games',
    permission: 'game.play',
    description: 'Main suit batu/gunting/kertas melawan RYE',
    async execute({ args, user, reply, profileRepo }) {
      const choice = args[0]?.toLowerCase();
      if (!SUIT_MAP[choice]) {
        await reply('Format: .suit <batu|gunting|kertas>');
        return;
      }
      const choices = Object.keys(SUIT_MAP);
      const botChoice = choices[Math.floor(Math.random() * choices.length)];
      if (choice === botChoice) {
        await reply(`Kamu: *${choice}* vs RYE: *${botChoice}*\nHasil: *Seri!*`);
        return;
      }
      if (SUIT_MAP[choice] === botChoice) {
        profileRepo.addStats(user.id, { balance: 15, exp: 10 });
        await reply(`Kamu: *${choice}* vs RYE: *${botChoice}*\nHasil: *Kamu Menang!* (+15 koin, +10 EXP)`);
      } else {
        await reply(`Kamu: *${choice}* vs RYE: *${botChoice}*\nHasil: *RYE Menang!*`);
      }
    },
  },
  {
    name: 'slot',
    aliases: ['fruitslot'],
    category: 'games',
    permission: 'game.play',
    cooldownMs: 3000,
    description: 'Putar mesin slot hiburan (.slot [taruhan])',
    async execute({ args, user, reply, profileRepo }) {
      const bet = Math.max(10, Math.min(500, Number.parseInt(args[0], 10) || 20));
      const p = profileRepo.ensureProfile(user.id, user.name);
      if (p.balance < bet) {
        await reply(`Saldo tidak cukup untuk taruhan ${bet} koin (saldo: ${p.balance}).`);
        return;
      }
      const r1 = SLOT_ICONS[Math.floor(Math.random() * SLOT_ICONS.length)];
      const r2 = SLOT_ICONS[Math.floor(Math.random() * SLOT_ICONS.length)];
      const r3 = SLOT_ICONS[Math.floor(Math.random() * SLOT_ICONS.length)];

      let delta = -bet;
      let status = 'Belum beruntung!';
      if (r1 === r2 && r2 === r3) {
        delta = bet * 4;
        status = `JACKPOT! (+${delta} koin)`;
      } else if (r1 === r2 || r2 === r3 || r1 === r3) {
        delta = Math.floor(bet * 0.5);
        status = `Menang kecil! (+${delta} koin)`;
      }
      const updated = profileRepo.addStats(user.id, { balance: delta });
      await reply(`[ ${r1} | ${r2} | ${r3} ]\n${status}\nSaldo: *${updated.balance}*`);
    },
  },
  {
    name: 'tebakangka',
    category: 'games',
    permission: 'game.play',
    description: 'Tebak angka 1–10 (.tebakangka <angka>)',
    async execute({ args, user, reply, profileRepo }) {
      const guess = Number.parseInt(args[0], 10);
      if (Number.isNaN(guess) || guess < 1 || guess > 10) {
        await reply('Format: .tebakangka <1-10>');
        return;
      }
      const secret = 1 + Math.floor(Math.random() * 10);
      if (guess === secret) {
        profileRepo.addStats(user.id, { balance: 40, exp: 20 });
        await reply(`Tepat sekali! Angkanya *${secret}*. (+40 koin, +20 EXP)`);
      } else {
        await reply(`Belum tepat! Angka yang benar adalah *${secret}*.`);
      }
    },
  },
  {
    name: 'susunkata',
    aliases: ['anagram'],
    category: 'games',
    permission: 'game.play',
    description: 'Tantangan menyusun huruf acak menjadi kata',
    async execute({ reply }) {
      const word = ANAGRAM_WORDS[Math.floor(Math.random() * ANAGRAM_WORDS.length)];
      const scrambled = [...word].sort(() => Math.random() - 0.5).join('').toUpperCase();
      await reply(`*Susun Kata*\nHuruf acak: \`${scrambled}\`\nPetunjuk: ${word.length} huruf, diawali '${word[0].toUpperCase()}'.`);
    },
  },
  {
    name: 'kuis',
    aliases: ['trivia', 'quiz'],
    category: 'games',
    permission: 'game.play',
    description: 'Dapatkan pertanyaan kuis pengetahuan umum',
    async execute({ reply }) {
      const item = TRIVIA_BANK[Math.floor(Math.random() * TRIVIA_BANK.length)];
      await reply(`*Kuis RYE*\n${item.q}\n_(Petunjuk: ${item.a.length} huruf)_`);
    },
  },
];
