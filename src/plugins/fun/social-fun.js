const GOMBAL = [
  'Kamu itu kayak Wi-Fi di kafe, bikin aku betah duduk berjam-jam.',
  'Kalau kamu jadi bug di kodeku, kayaknya nggak bakal aku fix deh.',
  'Kopi aja butuh gula biar manis, tapi hariku cukup lihat kamu.',
];

const JOKES = [
  'Kenapa programmer sering ketukar Halloween dan Natal? Karena Oct 31 == Dec 25!',
  'Kenapa komputer sering masuk angin? Soalnya kebanyakan buka Windows.',
  'Apa bedanya kamu sama Wi-Fi? Kalau Wi-Fi nyambung ke HP, kamu nyambung ke hati.',
];

const WYR = [
  'Bisa terbang tapi cuma setinggi 1 meter ATAU bisa menghilang tapi cuma saat tidak dilihat orang?',
  'Tidak pernah kehabisan baterai HP selamanya ATAU internet selalu 10 Gbps di mana pun?',
  'Punya uang tak terbatas tapi tidak boleh pakai internet ATAU hidup normal seperti sekarang?',
];

const NHIE = [
  'Aku tidak pernah pura-pura ketiduran supaya tidak balas chat.',
  'Aku tidak pernah lupa naruh kacamata/HP padahal lagi dipegang sendiri.',
  'Aku tidak pernah bilang "OTW" padahal baru mau mandi.',
];

const MAKANAN = [
  'Nasi Goreng Spesial', 'Mie Ayam Bakso', 'Sate Ayam Madura', 'Ayam Geprek Sambal Matah',
  'Soto Betawi', 'Nasi Padang Rendang', 'Bakmi Goreng', 'Ramen Kuah Pedas', 'Bubur Ayam',
];

const TAROT = [
  'The Fool — Awal baru, keberanian mencoba hal yang belum pernah dicoba.',
  'The Magician — Kamu punya semua kemampuan yang dibutuhkan untuk berhasil.',
  'The Star — Harapan baru, ketenangan, dan inspirasi yang mengalir.',
  'The Sun — Energi positif, kejelasan, dan keberhasilan yang dekat.',
  'Wheel of Fortune — Perubahan baik sedang berputar ke arahmu.',
];

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

export const plugins = [
  {
    name: 'gombal',
    aliases: ['gombalan', 'rizz'],
    category: 'fun',
    description: 'Kirim gombalan santai acak',
    async execute({ reply }) {
      await reply(`💬 ${pick(GOMBAL)}`);
    },
  },
  {
    name: 'jokes',
    aliases: ['dadjoke', 'lawak', 'receh'],
    category: 'fun',
    description: 'Kirim lelucon ringan acak',
    async execute({ reply }) {
      await reply(`😂 ${pick(JOKES)}`);
    },
  },
  {
    name: 'wyr',
    aliases: ['wouldyourather', 'thisorthat'],
    category: 'fun',
    description: 'Pertanyaan pilihan sulit (Would You Rather)',
    async execute({ reply }) {
      await reply(`*Pilih Mana (WYR)?*\n${pick(WYR)}`);
    },
  },
  {
    name: 'nhie',
    aliases: ['nevereverhave'],
    category: 'fun',
    description: 'Permainan Never Have I Ever',
    async execute({ reply }) {
      await reply(`*Never Have I Ever*\n${pick(NHIE)}`);
    },
  },
  {
    name: 'makanapa',
    aliases: ['pilihmakan'],
    category: 'fun',
    description: 'Rekomendasi menu makan acak saat bingung',
    async execute({ reply }) {
      await reply(`🍽️ Rekomendasi makan hari ini: *${pick(MAKANAN)}*!`);
    },
  },
  {
    name: 'tarot',
    aliases: ['kartutarot', 'fortunecookie'],
    category: 'fun',
    description: 'Tarik 1 kartu tarot hiburan',
    async execute({ reply }) {
      await reply(`🔮 *Kartu Tarot:*\n${pick(TAROT)}`);
    },
  },
  {
    name: 'rate',
    aliases: ['nilai'],
    category: 'fun',
    description: 'Beri nilai acak 1–100 untuk sesuatu (.rate <sesuatu>)',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) return reply('Format: .rate <sesuatu>');
      const score = 1 + Math.floor(Math.random() * 100);
      await reply(`Nilai untuk *${rawArgs}*: *${score}/100* ⭐`);
    },
  },
  {
    name: 'menfess',
    aliases: ['confess', 'confession'],
    category: 'fun',
    scope: 'private',
    cooldownMs: 30000,
    description: 'Kirim pesan anonim ke seseorang (.menfess nomor | nama_samaran | pesan)',
    async execute({ rawArgs, reply, whatsapp }) {
      const [numRaw, alias, ...msgParts] = String(rawArgs || '').split('|').map((s) => s.trim());
      const digits = String(numRaw || '').replace(/\D/g, '');
      const text = msgParts.join(' | ').trim();
      if (!digits || digits.length < 9 || !alias || !text) {
        return reply('Format: .menfess 628xxx | NamaSamaran | Isi pesan');
      }
      const targetJid = `${digits}@s.whatsapp.net`;
      const body = `💌 *Pesan Menfess Masuk*\nDari: *${alias}*\n\n"${text}"\n\n_Dikirim secara anonim melalui RYE Bot._`;
      if (whatsapp) {
        await whatsapp.sendMessage(targetJid, { text: body });
      }
      await reply(`Menfess berhasil dikirim ke ${digits}!`);
    },
  },
];
