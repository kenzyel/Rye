import crypto from 'node:crypto';
import dns from 'node:dns/promises';

const MORSE_MAP = {
  a: '.-', b: '-...', c: '-.-.', d: '-..', e: '.', f: '..-.', g: '--.', h: '....',
  i: '..', j: '.---', k: '-.-', l: '.-..', m: '--', n: '-.', o: '---', p: '.--.',
  q: '--.-', r: '.-.', s: '...', t: '-', u: '..-', v: '...-', w: '.--', x: '-..-',
  y: '-.--', z: '--..', 0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-',
  5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.', ' ': '/',
};

export function toRoman(num) {
  const table = [
    [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'],
    [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'],
    [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I'],
  ];
  let n = Math.floor(num);
  let out = '';
  for (const [val, sym] of table) {
    while (n >= val) {
      out += sym;
      n -= val;
    }
  }
  return out;
}

export function terbilang(n) {
  const satuan = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
  const num = Math.floor(Math.abs(n));
  if (num === 0) return 'nol';
  const rec = (x) => {
    if (x < 12) return satuan[x];
    if (x < 20) return `${rec(x - 10)} belas`;
    if (x < 100) return `${rec(Math.floor(x / 10))} puluh ${rec(x % 10)}`.trim();
    if (x < 200) return `seratus ${rec(x - 100)}`.trim();
    if (x < 1000) return `${rec(Math.floor(x / 100))} ratus ${rec(x % 100)}`.trim();
    if (x < 2000) return `seribu ${rec(x - 1000)}`.trim();
    if (x < 1_000_000) return `${rec(Math.floor(x / 1000))} ribu ${rec(x % 1000)}`.trim();
    if (x < 1_000_000_000) return `${rec(Math.floor(x / 1_000_000))} juta ${rec(x % 1_000_000)}`.trim();
    return `${rec(Math.floor(x / 1_000_000_000))} miliar ${rec(x % 1_000_000_000)}`.trim();
  };
  return (n < 0 ? 'minus ' : '') + rec(num).replace(/\s+/g, ' ').trim();
}

export function caesarShift(text, shift) {
  const s = ((shift % 26) + 26) % 26;
  return text.replace(/[a-z]/gi, (ch) => {
    const base = ch <= 'Z' ? 65 : 97;
    return String.fromCharCode(((ch.charCodeAt(0) - base + s) % 26) + base);
  });
}

export const plugins = [
  {
    name: 'bmi',
    aliases: ['imt'],
    category: 'tools',
    permission: 'tools.use',
    description: 'Hitung Indeks Massa Tubuh (.bmi <berat_kg> <tinggi_cm>)',
    async execute({ args, reply }) {
      const weight = Number(args[0]);
      const heightCm = Number(args[1]);
      if (!weight || !heightCm || weight <= 0 || heightCm <= 0) {
        await reply('Format: .bmi <berat_kg> <tinggi_cm>\nContoh: .bmi 65 170');
        return;
      }
      const bmi = weight / (heightCm / 100) ** 2;
      const cat =
        bmi < 18.5 ? 'Kurus' : bmi < 25 ? 'Normal' : bmi < 30 ? 'Berlebih' : 'Obesitas';
      await reply(`*Kalkulator BMI*\nBMI: *${bmi.toFixed(1)}*\nKategori: *${cat}*`);
    },
  },
  {
    name: 'binary',
    aliases: ['biner', 'text2binary'],
    category: 'tools',
    permission: 'tools.use',
    description: 'Ubah teks ke biner atau sebaliknya (.binary enc|dec <teks>)',
    async execute({ args, reply }) {
      const mode = args[0]?.toLowerCase();
      const input = args.slice(1).join(' ');
      if (!mode || !input) {
        await reply('Format: .binary <enc|dec> <teks>');
        return;
      }
      if (mode === 'enc') {
        const out = [...input].map((c) => c.charCodeAt(0).toString(2).padStart(8, '0')).join(' ');
        await reply(out);
      } else if (mode === 'dec') {
        const out = input
          .split(/\s+/)
          .map((b) => String.fromCharCode(Number.parseInt(b, 2)))
          .join('');
        await reply(out);
      } else {
        await reply('Gunakan `enc` atau `dec`.');
      }
    },
  },
  {
    name: 'morse',
    category: 'tools',
    permission: 'tools.use',
    description: 'Ubah teks menjadi sandi Morse',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) {
        await reply('Format: .morse <teks>');
        return;
      }
      const out = [...rawArgs.toLowerCase()].map((c) => MORSE_MAP[c] || c).join(' ');
      await reply(out);
    },
  },
  {
    name: 'rot13',
    category: 'tools',
    permission: 'tools.use',
    description: 'Encode/decode teks dengan cipher ROT13',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) {
        await reply('Format: .rot13 <teks>');
        return;
      }
      await reply(caesarShift(rawArgs, 13));
    },
  },
  {
    name: 'caesar',
    category: 'tools',
    permission: 'tools.use',
    description: 'Cipher Caesar (.caesar <geser> <teks>)',
    async execute({ args, reply }) {
      const shift = Number.parseInt(args[0], 10);
      const text = args.slice(1).join(' ');
      if (Number.isNaN(shift) || !text) {
        await reply('Format: .caesar <angka_geser> <teks>');
        return;
      }
      await reply(caesarShift(text, shift));
    },
  },
  {
    name: 'roman',
    aliases: ['romawi'],
    category: 'tools',
    permission: 'tools.use',
    description: 'Konversi angka (1–3999) menjadi angka Romawi',
    async execute({ args, reply }) {
      const n = Number.parseInt(args[0], 10);
      if (Number.isNaN(n) || n < 1 || n > 3999) {
        await reply('Format: .roman <1-3999>');
        return;
      }
      await reply(`${n} = *${toRoman(n)}*`);
    },
  },
  {
    name: 'terbilang',
    category: 'tools',
    permission: 'tools.use',
    description: 'Ubah angka menjadi teks terbilang bahasa Indonesia',
    async execute({ args, reply }) {
      const n = Number.parseInt(String(args[0] || '').replace(/[^\d-]/g, ''), 10);
      if (Number.isNaN(n)) {
        await reply('Format: .terbilang <angka>');
        return;
      }
      await reply(`*${n.toLocaleString('id-ID')}*\n${terbilang(n)}`);
    },
  },
  {
    name: 'genpass',
    aliases: ['password'],
    category: 'tools',
    permission: 'tools.use',
    description: 'Generate password acak yang kuat (.genpass [panjang])',
    async execute({ args, reply }) {
      const len = Math.max(8, Math.min(64, Number.parseInt(args[0], 10) || 16));
      const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*';
      const bytes = crypto.randomBytes(len);
      const pass = [...bytes].map((b) => chars[b % chars.length]).join('');
      await reply(`Password (${len} karakter):\n\`${pass}\``);
    },
  },
  {
    name: 'dns',
    aliases: ['dnslookup'],
    category: 'tools',
    permission: 'tools.use',
    description: 'Cek record DNS A/MX dari domain (.dns example.com)',
    async execute({ args, reply }) {
      const host = args[0]?.trim();
      if (!host) {
        await reply('Format: .dns <domain>');
        return;
      }
      const addrs = await dns.resolve4(host).catch(() => []);
      if (addrs.length === 0) {
        await reply(`DNS A record untuk '${host}' tidak ditemukan.`);
        return;
      }
      await reply(`*DNS Lookup: ${host}*\nIPv4:\n${addrs.map((ip) => `- ${ip}`).join('\n')}`);
    },
  },
  {
    name: 'cuaca',
    aliases: ['weather'],
    category: 'tools',
    permission: 'tools.use',
    description: 'Cek prakiraan cuaca kota (.cuaca Jakarta)',
    async execute({ rawArgs, reply }) {
      const city = rawArgs || 'Jakarta';
      const res = await fetch(`https://wttr.in/${encodeURIComponent(city)}?format=j1`);
      if (!res.ok) {
        await reply(`Gagal mengambil cuaca untuk '${city}'.`);
        return;
      }
      const cur = (await res.json())?.current_condition?.[0];
      if (!cur) {
        await reply(`Data cuaca '${city}' tidak tersedia.`);
        return;
      }
      await reply(
        [
          `*Cuaca — ${city}*`,
          `Suhu: ${cur.temp_C}°C (terasa ${cur.FeelsLikeC}°C)`,
          `Kelembapan: ${cur.humidity}% | Angin: ${cur.windspeedKmph} km/j`,
          `Kondisi: ${cur.weatherDesc?.[0]?.value || '-'}`,
        ].join('\n')
      );
    },
  },
  {
    name: 'todo',
    aliases: ['tugas', 'daftartugas'],
    category: 'tools',
    permission: 'tools.use',
    description: 'Daftar tugas pribadi (.todo add <teks> | list | done <no> | clear)',
    async execute({ args, msg, reply, settingsRepo }) {
      const key = `todo:${msg.senderJid}`;
      const list = JSON.parse(settingsRepo.get(key, '[]'));
      const sub = (args[0] || 'list').toLowerCase();

      if (sub === 'add') {
        const task = args.slice(1).join(' ').trim();
        if (!task) {
          await reply('Format: .todo add <tugas>');
          return;
        }
        list.push(task);
        settingsRepo.set(key, JSON.stringify(list));
        await reply(`Tugas #${list.length} ditambahkan: ${task}`);
        return;
      }
      if (sub === 'done' || sub === 'del') {
        const idx = Number.parseInt(args[1], 10) - 1;
        if (Number.isNaN(idx) || idx < 0 || idx >= list.length) {
          await reply('Nomor tugas tidak valid.');
          return;
        }
        const [removed] = list.splice(idx, 1);
        settingsRepo.set(key, JSON.stringify(list));
        await reply(`Tugas selesai & dihapus: *${removed}*`);
        return;
      }
      if (sub === 'clear') {
        settingsRepo.set(key, '[]');
        await reply('Semua daftar tugas dikosongkan.');
        return;
      }
      if (list.length === 0) {
        await reply('Daftar tugas Anda kosong. Tambah dengan `.todo add <tugas>`.');
        return;
      }
      await reply(`*Daftar Tugas Anda*\n${list.map((t, i) => `${i + 1}. ${t}`).join('\n')}`);
    },
  },
  {
    name: 'qr',
    aliases: ['qrcode', 'texttoqr'],
    category: 'tools',
    permission: 'tools.use',
    description: 'Buat gambar QR Code dari teks atau link (.qr <teks>)',
    async execute({ rawArgs, msg, reply, whatsapp }) {
      if (!rawArgs) {
        await reply('Format: .qr <teks atau link>');
        return;
      }
      const url = `https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${encodeURIComponent(rawArgs)}`;
      const res = await fetch(url);
      if (!res.ok) {
        await reply('Gagal membuat QR Code.');
        return;
      }
      const buf = Buffer.from(await res.arrayBuffer());
      if (whatsapp) {
        await whatsapp.sendMessage(
          msg.chatId,
          { image: buf, caption: `QR Code untuk:\n${rawArgs}` },
          { quoted: msg.raw }
        );
      } else {
        await reply(`QR Code dibuat (${buf.length} bytes).`);
      }
    },
  },
];
