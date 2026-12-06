const WORDLE_WORDS = ['DUNIA', 'CERAH', 'KODEK', 'PINTU', 'HUJAN', 'BOTOL', 'LAMPU', 'MEJAH', 'RUMAH', 'SUARA'];
const HANGMAN_WORDS = ['JAVASCRIPT', 'WHATSAPP', 'DATABASE', 'KOMPUTER', 'INDONESIA', 'ALGORITMA'];

const KIMIA_QUIZ = [
  { sym: 'H', name: 'Hidrogen' },
  { sym: 'O', name: 'Oksigen' },
  { sym: 'Au', name: 'Emas' },
  { sym: 'Ag', name: 'Perak' },
  { sym: 'Fe', name: 'Besi' },
  { sym: 'Na', name: 'Natrium' },
];

const RIDDLES = [
  { q: 'Semakin banyak diambil, semakin besar jadinya. Apakah aku?', a: 'Lubang' },
  { q: 'Aku punya kota tapi tak punya rumah, punya sungai tapi tak punya air. Apakah aku?', a: 'Peta' },
  { q: 'Aku selalu datang tapi tidak pernah benar-benar tiba hari ini. Apakah aku?', a: 'Besok' },
];

function scoreWordle(guess, secret) {
  return [...guess]
    .map((ch, i) => (ch === secret[i] ? '🟩' : secret.includes(ch) ? '🟨' : '⬜'))
    .join('');
}

export const plugins = [
  {
    name: 'wordle',
    category: 'games',
    permission: 'game.play',
    description: 'Main Wordle 5 huruf (.wordle start | .wordle <5_huruf> | .wordle end)',
    async execute({ args, msg, user, reply, gameEngine, profileRepo }) {
      const sub = (args[0] || '').toUpperCase();
      let session = gameEngine.getActiveSession(msg.chatId, 'wordle');

      if (sub === 'START' || (!session && !sub)) {
        if (session) return reply('Sesi Wordle masih berjalan! Tebak dengan `.wordle <5_huruf>`.');
        const secret = WORDLE_WORDS[Math.floor(Math.random() * WORDLE_WORDS.length)];
        gameEngine.createSession({
          chatId: msg.chatId,
          gameType: 'wordle',
          createdBy: msg.senderJid,
          initialState: { secret, attempts: [] },
        });
        await reply('*Wordle Dimulai!* Tebak kata 5 huruf (6 kesempatan) dengan `.wordle <kata>`.');
        return;
      }

      if (!session) return reply('Belum ada sesi Wordle. Mulai dengan `.wordle start`.');
      if (sub === 'END') {
        const st = JSON.parse(session.state_json);
        gameEngine.endSession(session.id);
        return reply(`Wordle diakhiri. Kata rahasianya: *${st.secret}*.`);
      }

      if (!/^[A-Z]{5}$/.test(sub)) return reply('Masukkan tepat 5 huruf A–Z (contoh: `.wordle RUMAH`).');

      const state = JSON.parse(session.state_json);
      const pattern = scoreWordle(sub, state.secret);
      state.attempts.push(`${sub} → ${pattern}`);

      if (sub === state.secret) {
        gameEngine.endSession(session.id, [msg.senderJid]);
        profileRepo.addStats(user.id, { balance: 50, exp: 30 });
        await reply(`*Wordle Terpecahkan!*\n${state.attempts.join('\n')}\n+50 koin, +30 EXP!`);
        return;
      }
      if (state.attempts.length >= 6) {
        gameEngine.endSession(session.id);
        await reply(`*Kesempatan Habis!*\n${state.attempts.join('\n')}\nJawaban: *${state.secret}*`);
        return;
      }

      gameEngine.updateSession(session.id, { status: 'playing', state });
      await reply(`*Wordle (${state.attempts.length}/6)*\n${state.attempts.join('\n')}`);
    },
  },
  {
    name: 'hangman',
    category: 'games',
    permission: 'game.play',
    description: 'Main Hangman tebak kata (.hangman start | .hangman <huruf> | .hangman end)',
    async execute({ args, msg, user, reply, gameEngine, profileRepo }) {
      const sub = (args[0] || '').toUpperCase();
      let session = gameEngine.getActiveSession(msg.chatId, 'hangman');

      if (sub === 'START' || (!session && !sub)) {
        if (session) return reply('Sesi Hangman masih aktif. Tebak 1 huruf: `.hangman <huruf>`.');
        const word = HANGMAN_WORDS[Math.floor(Math.random() * HANGMAN_WORDS.length)];
        gameEngine.createSession({
          chatId: msg.chatId,
          gameType: 'hangman',
          createdBy: msg.senderJid,
          initialState: { word, guessed: [], wrong: 0 },
        });
        await reply(`*Hangman Dimulai!*\nKata: \`${'_ '.repeat(word.length).trim()}\` (${word.length} huruf)\nTebak: \`.hangman <huruf>\``);
        return;
      }

      if (!session) return reply('Belum ada sesi Hangman. Mulai dengan `.hangman start`.');
      if (sub === 'END') {
        const st = JSON.parse(session.state_json);
        gameEngine.endSession(session.id);
        return reply(`Hangman diakhiri. Jawabannya: *${st.word}*.`);
      }
      if (!/^[A-Z]$/.test(sub)) return reply('Masukkan tepat 1 huruf A–Z.');

      const st = JSON.parse(session.state_json);
      if (!st.guessed.includes(sub)) {
        st.guessed.push(sub);
        if (!st.word.includes(sub)) st.wrong += 1;
      }
      const masked = [...st.word].map((c) => (st.guessed.includes(c) ? c : '_')).join(' ');
      if (!masked.includes('_')) {
        gameEngine.endSession(session.id, [msg.senderJid]);
        profileRepo.addStats(user.id, { balance: 45, exp: 25 });
        return reply(`*Hangman Menang!*\nKata: *${st.word}* (+45 koin, +25 EXP)`);
      }
      if (st.wrong >= 6) {
        gameEngine.endSession(session.id);
        return reply(`*Hangman Kalah!* (6 salah)\nKata yang benar: *${st.word}*`);
      }

      gameEngine.updateSession(session.id, { status: 'playing', state: st });
      await reply(`*Hangman* (Salah: ${st.wrong}/6)\n\`${masked}\`\nHuruf dicoba: ${st.guessed.join(', ')}`);
    },
  },
  {
    name: 'tebakkimia',
    category: 'games',
    permission: 'game.play',
    description: 'Kuis lambang unsur kimia',
    async execute({ reply }) {
      const item = KIMIA_QUIZ[Math.floor(Math.random() * KIMIA_QUIZ.length)];
      await reply(`*Tebak Unsur Kimia*\nApa nama unsur dengan lambang *${item.sym}*?\n_(Petunjuk: ${item.name.length} huruf, diawali '${item.name[0]}')_`);
    },
  },
  {
    name: 'riddle',
    aliases: ['siapakahaku'],
    category: 'games',
    permission: 'game.play',
    description: 'Teka-teki logika singkat',
    async execute({ reply }) {
      const r = RIDDLES[Math.floor(Math.random() * RIDDLES.length)];
      await reply(`*Teka-Teki*\n${r.q}\n_(Petunjuk: ${r.a.length} huruf)_`);
    },
  },
  {
    name: 'hilo',
    aliases: ['highlow'],
    category: 'games',
    permission: 'game.play',
    description: 'Tebak apakah angka berikutnya lebih tinggi atau rendah (.hilo high|low)',
    async execute({ args, user, reply, profileRepo }) {
      const pick = args[0]?.toLowerCase();
      if (!['high', 'low'].includes(pick)) {
        return reply('Format: .hilo <high|low>');
      }
      const first = 2 + Math.floor(Math.random() * 97);
      const second = 1 + Math.floor(Math.random() * 100);
      const win = (pick === 'high' && second > first) || (pick === 'low' && second < first);
      if (win) {
        profileRepo.addStats(user.id, { balance: 20, exp: 10 });
        await reply(`Angka awal: *${first}* → Berikutnya: *${second}*\nKamu Menang! (+20 koin, +10 EXP)`);
      } else {
        await reply(`Angka awal: *${first}* → Berikutnya: *${second}*\nBelum tepat!`);
      }
    },
  },
];
