const EIGHT_BALL = [
  'Ya, pasti!',
  'Kemungkinan besar iya.',
  'Coba tanya lagi nanti.',
  'Sebaiknya jangan terlalu berharap.',
  'Sepertinya tidak.',
  'Sangat mungkin terjadi!',
];

const QUOTES = [
  'Konsistensi kecil setiap hari mengalahkan semangat besar yang hanya sesaat.',
  'Jangan takut berjalan pelan, takutlah jika berhenti melangkah.',
  'Kode yang rapi hari ini menyelamatkan waktumu di masa depan.',
  'Setiap kesalahan adalah data baru untuk menjadi lebih baik.',
];

const PANTUN = [
  'Jalan-jalan ke Kota Baru,\nJangan lupa membeli duku.\nKalau hidup terasa pilu,\nAyo curhat sama RYE dulu.',
  'Pagi cerah minum jamu,\nDuduk santai di bawah jati.\nWalau tugas menumpuk selalu,\nTetap tenang dan kuatkan hati.',
];

const FAKTA = [
  'Madu alami hampir tidak pernah basi jika disimpan dalam wadah tertutup rapat.',
  'Gurita memiliki tiga jantung dan darah berwarna biru.',
  'Sinyal cahaya membutuhkan sekitar 8 menit 20 detik untuk sampai dari Matahari ke Bumi.',
  'Bug komputer pertama di tahun 1947 benar-benar disebabkan oleh seekor ngengat di dalam relay.',
];

const KHODAM = [
  'Harimau Putih',
  'Naga Emas',
  'Kucing Oren Sakti',
  'Elang Petir',
  'Tutup Panci Legendaris',
  'Macan Kumbang',
  'Rubah Ekor Sembilan',
  'Kopi Tubruk',
];

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

export const plugins = [
  {
    name: '8ball',
    aliases: ['apakah', 'bisakah', 'akankah', 'kapankah', 'magic8ball'],
    category: 'fun',
    description: 'Tanya kerang ajaib / 8-ball',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) {
        await reply('Format: .apakah <pertanyaan>');
        return;
      }
      await reply(`Pertanyaan: _${rawArgs}_\nJawaban: *${pick(EIGHT_BALL)}*`);
    },
  },
  {
    name: 'dadu',
    aliases: ['roll'],
    category: 'fun',
    description: 'Lempar dadu (1–6)',
    async execute({ reply }) {
      const n = 1 + Math.floor(Math.random() * 6);
      await reply(`Dadu bergulir dan berhenti di angka: *${n}*`);
    },
  },
  {
    name: 'koin',
    aliases: ['coinflip', 'flip'],
    category: 'fun',
    description: 'Lempar koin (Kepala / Ekor)',
    async execute({ reply }) {
      await reply(`Hasil lempar koin: *${Math.random() < 0.5 ? 'Kepala' : 'Ekor'}*`);
    },
  },
  {
    name: 'pilih',
    aliases: ['pick', 'pilihsatu'],
    category: 'fun',
    description: 'Bantu memilih secara acak (.pilih opsi1 | opsi2 | opsi3)',
    async execute({ rawArgs, reply }) {
      const options = String(rawArgs || '')
        .split('|')
        .map((s) => s.trim())
        .filter(Boolean);
      if (options.length < 2) {
        await reply('Format: .pilih opsi1 | opsi2 | opsi3');
        return;
      }
      await reply(`RYE memilih: *${pick(options)}*`);
    },
  },
  {
    name: 'quotes',
    aliases: ['katabijak', 'motivasi'],
    category: 'fun',
    description: 'Kirim kutipan bijak dan motivasi acak',
    async execute({ reply }) {
      await reply(`_"${pick(QUOTES)}"_`);
    },
  },
  {
    name: 'pantun',
    category: 'fun',
    description: 'Kirim pantun hiburan acak',
    async execute({ reply }) {
      await reply(pick(PANTUN));
    },
  },
  {
    name: 'fakta',
    aliases: ['faktaunik', 'lifefact'],
    category: 'fun',
    description: 'Kirim fakta unik acak',
    async execute({ reply }) {
      await reply(`*Fakta Unik:*\n${pick(FAKTA)}`);
    },
  },
  {
    name: 'khodam',
    aliases: ['cekkhodam', 'kodam'],
    category: 'fun',
    description: 'Cek khodam hiburan berdasarkan nama',
    async execute({ rawArgs, msg, reply }) {
      const name = rawArgs || msg.pushName || 'Kamu';
      let sum = 0;
      for (const c of name.toLowerCase()) sum += c.charCodeAt(0);
      await reply(`Khodam dari *${name}* adalah: *${KHODAM[sum % KHODAM.length]}*`);
    },
  },
  {
    name: 'ship',
    aliases: ['jodoh'],
    category: 'fun',
    description: 'Hitung persentase ship dua nama (.ship A | B)',
    async execute({ rawArgs, reply }) {
      const [a, b] = String(rawArgs || '').split('|').map((s) => s.trim());
      if (!a || !b) {
        await reply('Format: .ship NamaA | NamaB');
        return;
      }
      const pct = Math.floor(Math.random() * 101);
      await reply(`*Ship Meter*\n${a} 💕 ${b} = *${pct}%*`);
    },
  },
];
