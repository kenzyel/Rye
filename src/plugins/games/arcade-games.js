export const plugins = [
  {
    name: 'math',
    aliases: ['matematika', 'mathquiz'],
    category: 'games',
    permission: 'game.play',
    description: 'Kuis hitung cepat (.math start | .math <jawaban> | .math end)',
    async execute({ args, msg, user, reply, gameEngine, profileRepo }) {
      const sub = (args[0] || '').toLowerCase();
      let session = gameEngine.getActiveSession(msg.chatId, 'math');

      if (sub === 'start' || (!session && !sub)) {
        if (session) {
          const st = JSON.parse(session.state_json);
          return reply(`Soal aktif: *${st.expr} = ?*\nJawab dengan \`.math <angka>\`.`);
        }
        const a = 5 + Math.floor(Math.random() * 45);
        const b = 2 + Math.floor(Math.random() * 25);
        const ops = ['+', '-', '*'];
        const op = ops[Math.floor(Math.random() * ops.length)];
        const ans = op === '+' ? a + b : op === '-' ? a - b : a * b;
        const expr = `${a} ${op} ${b}`;
        gameEngine.createSession({
          chatId: msg.chatId,
          gameType: 'math',
          createdBy: msg.senderJid,
          initialState: { expr, ans },
        });
        return reply(`*Kuis Matematika*\nBerapakah *${expr}* ?\nJawab: \`.math <angka>\``);
      }

      if (!session) return reply('Mulai kuis dengan `.math start`.');
      if (sub === 'end') {
        const st = JSON.parse(session.state_json);
        gameEngine.endSession(session.id);
        return reply(`Kuis diakhiri. Jawabannya: *${st.ans}*.`);
      }

      const guess = Number.parseInt(sub, 10);
      const st = JSON.parse(session.state_json);
      if (Number.isNaN(guess)) return reply('Masukkan angka jawaban.');

      if (guess === st.ans) {
        gameEngine.endSession(session.id, [msg.senderJid]);
        profileRepo.addStats(user.id, { balance: 30, exp: 20 });
        return reply(`✅ Benar! *${st.expr} = ${st.ans}*. (+30 koin, +20 EXP)`);
      }
      await reply(`❌ Belum tepat! Coba lagi untuk *${st.expr}*.`);
    },
  },
  {
    name: 'dicebet',
    aliases: ['dadubet', 'taruhdadu'],
    category: 'games',
    permission: 'game.play',
    cooldownMs: 3000,
    description: 'Tebak dadu 1–6 dengan taruhan koin (.dicebet <1-6> [taruhan])',
    async execute({ args, user, reply, profileRepo }) {
      const pick = Number.parseInt(args[0], 10);
      const bet = Math.max(10, Math.min(300, Number.parseInt(args[1], 10) || 20));
      if (Number.isNaN(pick) || pick < 1 || pick > 6) {
        return reply('Format: .dicebet <1-6> [taruhan]');
      }
      const p = profileRepo.ensureProfile(user.id, user.name);
      if (p.balance < bet) return reply(`Saldo tidak cukup (saldo: ${p.balance}).`);
      const rolled = 1 + Math.floor(Math.random() * 6);
      const delta = rolled === pick ? bet * 4 : -bet;
      const updated = profileRepo.addStats(user.id, { balance: delta });
      await reply(
        `🎲 Dadu: *${rolled}* (pilihanmu: ${pick})\n${delta > 0 ? `Menang! +${delta} koin` : `Kalah -${bet} koin`}\nSaldo: *${updated.balance}*`
      );
    },
  },
  {
    name: 'rolet',
    aliases: ['roulette'],
    category: 'games',
    permission: 'game.play',
    cooldownMs: 3000,
    description: 'Putar rolet warna merah/hitam/hijau (.rolet <merah|hitam|hijau> [taruhan])',
    async execute({ args, user, reply, profileRepo }) {
      const color = args[0]?.toLowerCase();
      const bet = Math.max(10, Math.min(300, Number.parseInt(args[1], 10) || 20));
      if (!['merah', 'hitam', 'hijau'].includes(color)) {
        return reply('Format: .rolet <merah|hitam|hijau> [taruhan]');
      }
      const p = profileRepo.ensureProfile(user.id, user.name);
      if (p.balance < bet) return reply(`Saldo tidak cukup (saldo: ${p.balance}).`);

      const r = Math.random();
      const landed = r < 0.06 ? 'hijau' : r < 0.53 ? 'merah' : 'hitam';
      const mult = landed === 'hijau' ? 10 : 1;
      const delta = landed === color ? bet * mult : -bet;
      const updated = profileRepo.addStats(user.id, { balance: delta });
      await reply(
        `🎡 Rolet berhenti di *${landed.toUpperCase()}*!\n${delta > 0 ? `Menang! +${delta} koin` : `Kalah -${bet} koin`}\nSaldo: *${updated.balance}*`
      );
    },
  },
];
