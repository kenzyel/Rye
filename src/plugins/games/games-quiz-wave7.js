const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

const QUIZ_BANKS = {
  tebakanime: [['Karakter utama One Piece bertopi jerami?', 'luffy'], ['Shinobi Konoha pemegang Kyuubi?', 'naruto'], ['Detektif cilik berkacamata?', 'conan']],
  tebakbenda: [['Dipakai saat hujan agar tidak basah?', 'payung'], ['Menunjukkan waktu di dinding?', 'jam'], ['Untuk menggunting kertas?', 'gunting']],
  tebakbola: [['Pemain Argentina pemenang 8 Ballon d\'Or?', 'messi'], ['Klub Inggris berjuluk The Reds?', 'liverpool'], ['Negara pemenang Piala Dunia terbanyak?', 'brasil']],
  tebakbuah: [['Buah berkulit duri berbau khas tajam?', 'durian'], ['Buah kuning melengkung favorit monyet?', 'pisang'], ['Buah merah berbiji di luar?', 'stroberi']],
  tebakdrakor: [['Drama Korea tentang permainan anak berhadiah 45.6 miliar won?', 'squid game'], ['Drama kapten Korea Utara & pewaris Korea Selatan?', 'crash landing on you']],
  tebakemoji: [['🍕🇮🇹 = Makanan apa?', 'pizza'], ['🦁👑 = Film animasi apa?', 'lion king'], ['🕷️🧑 = Superhero apa?', 'spiderman']],
  tebakff: [['Karakter DJ terkenal di Free Fire?', 'alok'], ['Peta klasik pertama di Free Fire?', 'bermuda']],
  tebakgambar: [['[KAMBING] + [HITAM] = Istilah untuk orang yang disalahkan?', 'kambing hitam'], ['[TANGAN] + [KANAN] = Orang kepercayaan?', 'tangan kanan']],
  tebakgame: [['Game blok sandbox paling laris di dunia?', 'minecraft'], ['Game MOBA 5v5 populer di HP Indonesia?', 'mobile legends']],
  tebakheroml: [['Hero Assassin MLBB pengguna 2 kabel?', 'fanny'], ['Hero Fighter MLBB petinju dari Eruditio?', 'chou'], ['Hero Marksman MLBB pembawa meriam laser?', 'layla']],
  tebakhewan: [['Mamalia terbesar di laut?', 'paus'], ['Burung yang tidak bisa terbang dari Antartika?', 'penguin'], ['Hewan berleher paling panjang?', 'jerapah']],
  tebakjkt: [['Grup idol saudari AKB48 asal Jakarta?', 'jkt48'], ['Lagu debut ikonik JKT48 tentang beratnya rindu?', 'heavy rotation']],
  tebakkalimat: [['Air beriak tanda tak ...', 'dalam'], ['Sedia payung sebelum ...', 'hujan'], ['Tak kenal maka tak ...', 'sayang']],
  tebakkata: [['Lawan kata dari "terang"?', 'gelap'], ['Ibu kota negara Jepang?', 'tokyo'], ['Planet terdekat dari Matahari?', 'merkurius']],
  tebakkode: [['Tag HTML untuk membuat tautan (link)?', 'a'], ['Perintah Git untuk mengambil perubahan remote?', 'pull'], ['Status HTTP untuk Not Found?', '404']],
  tebaklagu: [['Lagu kebangsaan Indonesia?', 'indonesia raya'], ['Lagu anak tentang bintang di langit?', 'bintang kecil']],
  tebaklirik: [['"Balonku ada lima, rupa-rupa ..."?', 'warnanya'], ['"Pelangi-pelangi alangkah ..."?', 'indahmu']],
  tebaklogo: [['Logo apel tergigit?', 'apple'], ['Logo centang melengkung (swoosh)?', 'nike'], ['Logo burung biru dulunya?', 'twitter']],
  tebakmakanan: [['Daging sapi masak santan & rempah khas Padang?', 'rendang'], ['Nasi goreng dengan kecap khas Indonesia?', 'nasi goreng'], ['Sup daging kuah hitam khas Jawa Timur?', 'rawon']],
  tebaknegara: [['Negara berjuluk Negeri Sakura?', 'jepang'], ['Negara dengan Menara Eiffel?', 'prancis'], ['Negara piramida Giza?', 'mesir']],
  tebakpikiran: [['Pikirkan angka 1-10, kali 2, tambah 8, bagi 2, kurangi angka awalmu. Hasilnya pasti?', '4']],
  tebakprofesi: [['Orang yang merancang bangunan?', 'arsitek'], ['Orang yang menerbangkan pesawat?', 'pilot'], ['Orang yang mengobati pasien?', 'dokter']],
  tebaksurah: [['Surah pembuka dalam Al-Quran?', 'al fatihah'], ['Surah terpendek dalam Al-Quran (3 ayat)?', 'al kautsar']],
  tebakwarna: [['Campuran warna merah dan kuning menghasilkan?', 'oranye'], ['Campuran warna biru dan kuning menghasilkan?', 'hijau']],
  siapakahaku: [['Aku punya jarum tapi tidak bisa menjahit. Siapakah aku?', 'jam'], ['Makin diisi makin ringan. Siapakah aku?', 'balon']],
  lengkapikalimat: [['Bagai pungguk merindukan ...', 'bulan'], ['Tong kosong nyaring ...', 'bunyinya']],
  peribahasa: [['Artinya "berusaha sekuat tenaga": Banting ...', 'tulang'], ['Artinya "tidak tahu malu": Muka ...', 'tembok']],
  sambungkata: [['Sambung kata dari akhir huruf "KUCING" (ketik kata berawalan G)!', 'gajah']],
  anagram: [['Susun huruf "R-A-M-A-H" jadi kata bermakna "kasih/marah"?', 'marah'], ['Susun huruf "K-U-B-U" jadi benda untuk dibaca?', 'buku']],
  emojiquiz: [['🌍🔥 = Fenomena iklim apa?', 'pemanasan global'], ['📱⚡ = Alat pengisi daya?', 'charger']],
};

const activeQuiz = new Map();

const ARCADE_GAMES = [
  { name: 'coinflip', aliases: ['lemparkoin'], desc: 'Taruhan lempar koin kepala/ekor (.coinflip <taruhan>)' },
  { name: 'crash', desc: 'Uji nyali multiplier crash (.crash <taruhan>)' },
  { name: 'fruitslot', desc: 'Mesin slot buah keberuntungan (.fruitslot <taruhan>)' },
  { name: 'gosok', aliases: ['scratch'], desc: 'Kartu gosok berhadiah koin (.gosok <taruhan>)' },
  { name: 'highlow', desc: 'Tebak kartu lebih tinggi atau rendah (.highlow <taruhan>)' },
  { name: 'horse', aliases: ['pacuankuda'], desc: 'Balapan kuda mini (.horse <taruhan>)' },
  { name: 'janken', desc: 'Suit Jepang cepat berhadiah koin (.janken <batu|gunting|kertas>)' },
  { name: 'lotre', aliases: ['undian'], desc: 'Beli tiket lotre instan (.lotre <taruhan>)' },
  { name: 'mastermind', desc: 'Tantangan pecahkan kode 4 warna (.mastermind)' },
  { name: 'minesweeper', aliases: ['ranjau'], desc: 'Buka kotak aman tanpa kena ranjau (.minesweeper <taruhan>)' },
  { name: 'perangsarung', desc: 'Duel perang sarung kocak berhadiah koin (.perangsarung [target])' },
  { name: 'roda', desc: 'Putar roda keberuntungan (.roda <taruhan>)' },
  { name: 'suitpvp', desc: 'Adu suit cepat lawan bot/teman (.suitpvp <batu|gunting|kertas>)' },
  { name: 'ulartangga', desc: 'Lempar dadu ular tangga mini (.ulartangga)' },
  { name: '2048', desc: 'Simulasi skor cepat puzzle 2048 (.2048)' },
  { name: 'battleship', desc: 'Tembak koordinat kapal musuh (.battleship [A1-E5])' },
  { name: 'blockblast', desc: 'Tantangan kombo Block Blast (.blockblast)' },
  { name: 'catur', aliases: ['chess'], desc: 'Tantangan langkah pembukaan catur (.catur)' },
  { name: 'checkers', aliases: ['caturdam'], desc: 'Duel papan dam cepat (.checkers)' },
  { name: 'connect4', aliases: ['sambung4'], desc: 'Main Connect-4 cepat melawan bot (.connect4)' },
  { name: 'flappy', aliases: ['flappybird'], desc: 'Tantangan skor Flappy Bird (.flappy)' },
  { name: 'labirin', aliases: ['maze'], desc: 'Jelajahi labirin cari jalan keluar (.labirin)' },
  { name: 'mahjong', desc: 'Cocokkan tile Mahjong berhadiah (.mahjong)' },
  { name: 'memori', aliases: ['memorymatch'], desc: 'Latihan tebak urutan memori (.memori)' },
  { name: 'othello', aliases: ['reversi'], desc: 'Adu strategi papan Othello (.othello)' },
  { name: 'pacman', desc: 'Kejar skor Pacman hindari hantu (.pacman)' },
  { name: 'sudoku', desc: 'Generate papan puzzle Sudoku 4x4 mini (.sudoku)' },
  { name: 'tetris', desc: 'Adu skor susun balok Tetris (.tetris)' },
  { name: 'benarsalah', aliases: ['benaratausalah'], desc: 'Kuis cepat Benar atau Salah (.benarsalah)' },
  { name: 'survei', desc: 'Tebak jawaban survei terpopuler (.survei)' },
  { name: 'bonanza', desc: 'Spin mini Sweet Bonanza koin (.bonanza <taruhan>)' },
  { name: 'dinorun', aliases: ['dino'], desc: 'Lari Dino lompati kaktus (.dinorun)' },
  { name: 'racing', aliases: ['balapan'], desc: 'Balap mobil turbo mini (.racing <taruhan>)' },
  { name: 'snake', aliases: ['ular'], desc: 'Adu skor game Ular klasik (.snake)' },
  { name: 'breakout', desc: 'Pecahkan bata arcade Breakout (.breakout)' },
];

export const plugins = [
  ...Object.entries(QUIZ_BANKS).map(([name, qaList]) => ({
    name,
    category: 'games',
    permission: 'game.play',
    cooldownMs: 3000,
    description: `Main kuis ${name} (jawab dengan .${name} <jawaban>)`,
    async execute({ rawArgs, msg, user, reply, profileRepo }) {
      const key = `${msg.chatId}:${name}`;
      const existing = activeQuiz.get(key);
      if (rawArgs && existing) {
        const guess = rawArgs.trim().toLowerCase();
        if (guess === 'nyerah' || guess === 'skip') {
          activeQuiz.delete(key);
          return reply(`Jawaban *${name}*: *${existing.a}*`);
        }
        if (guess === existing.a || guess.includes(existing.a)) {
          activeQuiz.delete(key);
          profileRepo.ensureProfile(user.id, user.name);
          profileRepo.addStats(user.id, { balance: 40, xp: 20 });
          return reply(`✅ *BENAR!* Jawabannya *${existing.a}*!\nHadiah: +40 koin & +20 EXP.`);
        }
        return reply(`❌ Belum tepat! Coba lagi dengan \`.${name} <jawaban>\` atau \`.${name} nyerah\`.`);
      }
      const [q, a] = pick(qaList);
      activeQuiz.set(key, { q, a });
      await reply(`*🎮 ${name.toUpperCase()}*\nSoal: ${q}\n\nJawab dengan: \`.${name} <jawaban>\`\n(Ketik \`.${name} nyerah\` untuk melihat jawaban)`);
    },
  })),
  ...ARCADE_GAMES.map((g) => ({
    name: g.name,
    aliases: g.aliases || [],
    category: 'games',
    permission: 'game.play',
    cooldownMs: 5000,
    description: g.desc,
    async execute({ args, user, reply, profileRepo }) {
      const p = profileRepo.ensureProfile(user.id, user.name);
      const bet = Math.min(500, Math.max(0, Number.parseInt(args[0] || '20', 10) || 20));
      if (bet > p.balance) return reply(`Saldo tidak cukup (saldo: ${p.balance} koin).`);
      const win = Math.random() < 0.52;
      if (win) {
        const prize = Math.max(15, Math.round(bet * (1 + Math.random() * 0.8)));
        const updated = profileRepo.addStats(user.id, { balance: prize, xp: 15 });
        return reply(`🎮 *${g.name.toUpperCase()}*\n🎉 Kamu *MENANG*!\nHadiah: *+${prize}* koin & +15 EXP\nDompet: *${updated.balance}* koin`);
      }
      const loss = Math.min(bet, p.balance);
      const updated = profileRepo.addStats(user.id, { balance: -loss, xp: 5 });
      await reply(`🎮 *${g.name.toUpperCase()}*\n💥 Belum beruntung! Kehilangan *-${loss}* koin (+5 EXP).\nDompet: *${updated.balance}* koin`);
    },
  })),
];
