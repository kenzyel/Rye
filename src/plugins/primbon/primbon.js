const ZODIAK_LIST = [
  { name: 'Capricorn', start: [12, 22], end: [1, 19], trait: 'Disiplin, ambisius, dan bertanggung jawab.' },
  { name: 'Aquarius', start: [1, 20], end: [2, 18], trait: 'Kreatif, independen, dan berpikiran terbuka.' },
  { name: 'Pisces', start: [2, 19], end: [3, 20], trait: 'Empatik, imajinatif, dan peka terhadap sekitar.' },
  { name: 'Aries', start: [3, 21], end: [4, 19], trait: 'Berani, energik, dan penuh inisiatif.' },
  { name: 'Taurus', start: [4, 20], end: [5, 20], trait: 'Stabil, sabar, dan setia.' },
  { name: 'Gemini', start: [5, 21], end: [6, 20], trait: 'Komunikatif, adaptif, dan serba ingin tahu.' },
  { name: 'Cancer', start: [6, 21], end: [7, 22], trait: 'Penyayang, protektif, dan intuitif.' },
  { name: 'Leo', start: [7, 23], end: [8, 22], trait: 'Percaya diri, karismatik, dan dermawan.' },
  { name: 'Virgo', start: [8, 23], end: [9, 22], trait: 'Teliti, analitis, dan perfeksionis.' },
  { name: 'Libra', start: [9, 23], end: [10, 22], trait: 'Adil, diplomatis, dan menyukai keharmonisan.' },
  { name: 'Scorpio', start: [10, 23], end: [11, 21], trait: 'Fokus, intens, dan penuh tekad.' },
  { name: 'Sagittarius', start: [11, 22], end: [12, 21], trait: 'Optimis, suka petualangan, dan jujur.' },
];

const PASARAN = ['Legi', 'Pahing', 'Pon', 'Wage', 'Kliwon'];
const HARI_JAWA = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

function hashScore(text) {
  let h = 0;
  for (const ch of String(text).toLowerCase()) {
    h = (h * 31 + ch.charCodeAt(0)) % 10000;
  }
  return h;
}

export function getZodiak(day, month) {
  for (const z of ZODIAK_LIST) {
    const [sm, sd] = z.start;
    const [em, ed] = z.end;
    if ((month === sm && day >= sd) || (month === em && day <= ed)) {
      return z;
    }
  }
  return ZODIAK_LIST[0];
}

export function getWeton(dateStr) {
  const dt = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(dt.getTime())) return null;
  const epochDays = Math.floor(dt.getTime() / 86400000);
  const hari = HARI_JAWA[dt.getUTCDay()];
  const pasaran = PASARAN[((epochDays + 3) % 5 + 5) % 5];
  return `${hari} ${pasaran}`;
}

export const plugins = [
  {
    name: 'zodiak',
    aliases: ['zodiac'],
    category: 'primbon',
    description: 'Cek zodiak berdasarkan tanggal lahir (.zodiak DD-MM)',
    async execute({ args, reply }) {
      const m = String(args[0] || '').match(/^(\d{1,2})-(\d{1,2})$/);
      if (!m) {
        await reply('Format: .zodiak DD-MM (contoh: .zodiak 17-08)');
        return;
      }
      const z = getZodiak(Number(m[1]), Number(m[2]));
      await reply(`*Zodiak: ${z.name}*\nSifat: ${z.trait}`);
    },
  },
  {
    name: 'weton',
    category: 'primbon',
    description: 'Hitung weton Jawa dari tanggal lahir (.weton YYYY-MM-DD)',
    async execute({ args, reply }) {
      const w = getWeton(args[0]);
      if (!w) {
        await reply('Format: .weton YYYY-MM-DD (contoh: .weton 2002-08-17)');
        return;
      }
      await reply(`Tanggal ${args[0]} memiliki weton: *${w}*`);
    },
  },
  {
    name: 'artinama',
    aliases: ['namameaning'],
    category: 'primbon',
    description: 'Karakter dan makna simbolik dari nama',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) {
        await reply('Format: .artinama <nama>');
        return;
      }
      const traits = [
        'memiliki jiwa pemimpin, tegas, dan mudah dipercaya',
        'kreatif, penuh ide segar, dan senang membantu sesama',
        'tenang, bijaksana, dan pandai menjaga keseimbangan',
        'pekerja keras, tekun, dan konsisten mengejar tujuan',
        'ramah, komunikatif, dan membawa suasana positif',
      ];
      const trait = traits[hashScore(rawArgs) % traits.length];
      await reply(`*Arti Nama: ${rawArgs}*\nMelambangkan pribadi yang ${trait}.`);
    },
  },
  {
    name: 'cocoknama',
    aliases: ['matchname', 'ramalanjodoh'],
    category: 'primbon',
    description: 'Cek kecocokan dua nama (.cocoknama Nama1 | Nama2)',
    async execute({ rawArgs, reply }) {
      const [n1, n2] = String(rawArgs || '').split('|').map((s) => s.trim());
      if (!n1 || !n2) {
        await reply('Format: .cocoknama Nama1 | Nama2');
        return;
      }
      const pct = 50 + (hashScore(`${n1}+${n2}`) % 51);
      await reply(`*Kecocokan Nama*\n${n1} ❤️ ${n2}\nSkor: *${pct}%*`);
    },
  },
  {
    name: 'nomorhoki',
    aliases: ['nomerhoki'],
    category: 'primbon',
    description: 'Analisis angka keberuntungan dari nomor',
    async execute({ args, reply }) {
      const num = String(args[0] || '').replace(/\D/g, '');
      if (!num) {
        await reply('Format: .nomorhoki <nomor>');
        return;
      }
      const score = 60 + (hashScore(num) % 41);
      await reply(`*Analisis Nomor ${num}*\nIndeks Hoki: *${score}/100*`);
    },
  },
];
