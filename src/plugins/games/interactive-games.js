const CAK_LONTONG = [
  { q: 'Matahari tenggelam di sebelah...', a: 'gawat', clue: 'Kalau tenggelam beneran kan bahaya!' },
  { q: 'Orang yang biasanya membawa surat disebut...', a: 'kurir', clue: '5 huruf, bisa juga tukang pos.' },
  { q: 'Hewan yang paling kaya di dunia adalah...', a: 'beruang', clue: 'Karena dia ber-uang!' },
];

const FAMILY100 = [
  { q: 'Sebutkan sesuatu yang sering ketinggalan saat keluar rumah!', answers: ['hp', 'dompet', 'kunci', 'helm', 'charger'] },
  { q: 'Minuman yang sering dipesan di kafe?', answers: ['kopi', 'teh', 'latte', 'matcha', 'coklat'] },
];

const FLAGS = [
  { flag: '🇮🇩', country: 'Indonesia' },
  { flag: '🇯🇵', country: 'Jepang' },
  { flag: '🇰🇷', country: 'Korea Selatan' },
  { flag: '🇧🇷', country: 'Brasil' },
  { flag: '🇫🇷', country: 'Prancis' },
  { flag: '🇩🇪', country: 'Jerman' },
];

function drawCard() {
  return Math.min(10, 1 + Math.floor(Math.random() * 13));
}

function renderTttBoard(board) {
  const sym = (v, i) => (v === 'X' ? '❌' : v === 'O' ? '⭕' : `${i + 1}️⃣`);
  return [
    `${sym(board[0], 0)} ${sym(board[1], 1)} ${sym(board[2], 2)}`,
    `${sym(board[3], 3)} ${sym(board[4], 4)} ${sym(board[5], 5)}`,
    `${sym(board[6], 6)} ${sym(board[7], 7)} ${sym(board[8], 8)}`,
  ].join('\n');
}

function checkTttWinner(b) {
  const lines = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6],
  ];
  for (const [a, c, d] of lines) {
    if (b[a] && b[a] === b[c] && b[a] === b[d]) return b[a];
  }
  return b.every(Boolean) ? 'DRAW' : null;
}

export const plugins = [
  {
    name: 'tictactoe',
    aliases: ['ttt', 'tic'],
    category: 'games',
    permission: 'game.play',
    description: 'Main Tic-Tac-Toe lawan bot (.ttt start | .ttt <1-9> | .ttt end)',
    async execute({ args, msg, user, reply, gameEngine, profileRepo }) {
      const sub = (args[0] || '').toLowerCase();
      let session = gameEngine.getActiveSession(msg.chatId, 'tictactoe');

      if (sub === 'start' || (!session && !sub)) {
        if (session) {
          await reply('Masih ada papan TicTacToe aktif. Gunakan `.ttt <1-9>` atau `.ttt end`.');
          return;
        }
        const board = Array(9).fill('');
        gameEngine.createSession({
          chatId: msg.chatId,
          gameType: 'tictactoe',
          createdBy: msg.senderJid,
          initialState: { board },
        });
        await reply(`*Tic-Tac-Toe Dimulai!*\n${renderTttBoard(board)}\n\nPilih kotak dengan \`.ttt <1-9>\`.`);
        return;
      }

      if (!session) {
        await reply('Belum ada sesi TicTacToe. Mulai dengan `.ttt start`.');
        return;
      }

      if (sub === 'end') {
        gameEngine.endSession(session.id);
        await reply('Sesi TicTacToe diakhiri.');
        return;
      }

      const pos = Number.parseInt(sub, 10) - 1;
      const state = JSON.parse(session.state_json || '{}');
      const board = state.board || Array(9).fill('');

      if (Number.isNaN(pos) || pos < 0 || pos > 8 || board[pos]) {
        await reply('Pilih nomor kotak 1–9 yang masih kosong.');
        return;
      }

      board[pos] = 'X';
      let winner = checkTttWinner(board);
      if (!winner) {
        const empty = board.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
        const botMove = empty[Math.floor(Math.random() * empty.length)];
        if (botMove !== undefined) board[botMove] = 'O';
        winner = checkTttWinner(board);
      }

      if (winner) {
        gameEngine.endSession(session.id, winner === 'X' ? [msg.senderJid] : []);
        if (winner === 'X') profileRepo.addStats(user.id, { balance: 35, exp: 20 });
        const msgWin =
          winner === 'X'
            ? 'Kamu Menang! (+35 koin, +20 EXP)'
            : winner === 'O'
              ? 'RYE Menang!'
              : 'Hasil Seri!';
        await reply(`${renderTttBoard(board)}\n\n*${msgWin}*`);
        return;
      }

      gameEngine.updateSession(session.id, { status: 'playing', state: { board } });
      await reply(`${renderTttBoard(board)}\nGiliranmu: \`.ttt <1-9>\``);
    },
  },
  {
    name: 'blackjack',
    aliases: ['bj'],
    category: 'games',
    permission: 'game.play',
    cooldownMs: 3000,
    description: 'Main Blackjack cepat melawan dealer RYE (.bj [taruhan])',
    async execute({ args, user, reply, profileRepo }) {
      const bet = Math.max(10, Math.min(300, Number.parseInt(args[0], 10) || 25));
      const p = profileRepo.ensureProfile(user.id, user.name);
      if (p.balance < bet) {
        await reply(`Saldo tidak cukup (butuh ${bet}, saldo: ${p.balance}).`);
        return;
      }
      const playerScore = drawCard() + drawCard();
      let dealerScore = drawCard() + drawCard();
      while (dealerScore < 16) dealerScore += drawCard();

      let delta = -bet;
      let outcome = 'Dealer Menang!';
      if (playerScore > 21) {
        outcome = 'Bust! Kamu kalah.';
      } else if (dealerScore > 21 || playerScore > dealerScore) {
        delta = bet;
        outcome = `Kamu Menang! (+${bet} koin)`;
      } else if (playerScore === dealerScore) {
        delta = 0;
        outcome = 'Seri (Push)!';
      }
      const updated = profileRepo.addStats(user.id, { balance: delta });
      await reply(
        `*Blackjack*\nKartumu: *${playerScore}* | Dealer: *${dealerScore}*\n${outcome}\nSaldo: *${updated.balance}*`
      );
    },
  },
  {
    name: 'caklontong',
    aliases: ['tekateki'],
    category: 'games',
    permission: 'game.play',
    description: 'Tebak-tebakan kocak ala Cak Lontong',
    async execute({ reply }) {
      const q = CAK_LONTONG[Math.floor(Math.random() * CAK_LONTONG.length)];
      await reply(`*Cak Lontong*\n${q.q}\n_(Petunjuk: ${q.clue})_`);
    },
  },
  {
    name: 'family100',
    aliases: ['f100'],
    category: 'games',
    permission: 'game.play',
    description: 'Pertanyaan survei Family 100',
    async execute({ reply }) {
      const q = FAMILY100[Math.floor(Math.random() * FAMILY100.length)];
      await reply(`*Family 100*\n${q.q}\n_(Ada ${q.answers.length} jawaban top survei)_`);
    },
  },
  {
    name: 'tebakbendera',
    aliases: ['tbendera', 'bendera'],
    category: 'games',
    permission: 'game.play',
    description: 'Tebak nama negara dari emoji bendera',
    async execute({ reply }) {
      const item = FLAGS[Math.floor(Math.random() * FLAGS.length)];
      await reply(`*Tebak Bendera*\nNegara manakah ini? ${item.flag}\n_(Petunjuk: diawali '${item.country[0]}')_`);
    },
  },
];
