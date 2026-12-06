import crypto from 'node:crypto';

const UPSIDE_MAP = {
  a: 'ɐ', b: 'q', c: 'ɔ', d: 'p', e: 'ǝ', f: 'ɟ', g: 'ƃ', h: 'ɥ', i: 'ᴉ', j: 'ɾ',
  k: 'ʞ', l: 'l', m: 'ɯ', n: 'u', o: 'o', p: 'd', q: 'b', r: 'ɹ', s: 's', t: 'ʇ',
  u: 'n', v: 'ʌ', w: 'ʍ', x: 'x', y: 'ʎ', z: 'z',
};

const LEET_MAP = { a: '4', e: '3', i: '1', o: '0', s: '5', t: '7', g: '9', b: '8' };

function mapUnicode(text, upperStart, lowerStart) {
  return [...text]
    .map((ch) => {
      const code = ch.charCodeAt(0);
      if (code >= 65 && code <= 90) return String.fromCodePoint(upperStart + (code - 65));
      if (code >= 97 && code <= 122) return String.fromCodePoint(lowerStart + (code - 97));
      return ch;
    })
    .join('');
}

export const plugins = [
  {
    name: 'baliktext',
    aliases: ['fliptext', 'reverse'],
    category: 'tools',
    description: 'Balik urutan huruf teks (.baliktext <teks>)',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) return reply('Gunakan: `.baliktext <teks>`');
      await reply([...rawArgs].reverse().join(''));
    },
  },
  {
    name: 'hitungkata',
    aliases: ['wordcount', 'statteks'],
    category: 'tools',
    description: 'Hitung jumlah kata, karakter, dan baris (.hitungkata <teks>)',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) return reply('Gunakan: `.hitungkata <teks>`');
      const words = rawArgs.trim().split(/\s+/).filter(Boolean).length;
      const lines = rawArgs.split(/\r?\n/).length;
      const chars = rawArgs.length;
      const noSpace = rawArgs.replace(/\s/g, '').length;
      await reply(`*Statistik Teks*\n• Kata: *${words}*\n• Karakter: *${chars}* (${noSpace} tanpa spasi)\n• Baris: *${lines}*`);
    },
  },
  {
    name: 'gantiteks',
    category: 'tools',
    description: 'Cari dan ganti kata dalam teks (.gantiteks cari|ganti|teks)',
    async execute({ rawArgs, reply }) {
      const [find, rep, ...rest] = rawArgs.split('|');
      const text = rest.join('|');
      if (!find || !text) return reply('Gunakan: `.gantiteks lama|baru|teks lengkap`');
      await reply(text.split(find).join(rep || ''));
    },
  },
  {
    name: 'nomori',
    aliases: ['nomorbaris'],
    category: 'tools',
    description: 'Beri nomor urut pada setiap baris teks',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) return reply('Gunakan: `.nomori baris1\\nbaris2`');
      const out = rawArgs.split(/\r?\n/).map((l, i) => `${i + 1}. ${l}`).join('\n');
      await reply(out);
    },
  },
  {
    name: 'urutkan',
    category: 'tools',
    description: 'Urutkan kata/baris secara alfabetis (.urutkan <teks dipisah koma/baris>)',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) return reply('Gunakan: `.urutkan mangga, apel, jeruk`');
      const items = rawArgs.includes('\n') ? rawArgs.split(/\r?\n/) : rawArgs.split(',');
      await reply(items.map((s) => s.trim()).filter(Boolean).sort((a, b) => a.localeCompare(b, 'id')).join('\n'));
    },
  },
  {
    name: 'acakurutan',
    category: 'tools',
    description: 'Acak urutan item (.acakurutan item1, item2, item3)',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) return reply('Gunakan: `.acakurutan a, b, c, d`');
      const items = (rawArgs.includes('\n') ? rawArgs.split(/\r?\n/) : rawArgs.split(',')).map((s) => s.trim()).filter(Boolean);
      for (let i = items.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [items[i], items[j]] = [items[j], items[i]];
      }
      await reply(items.map((x, i) => `${i + 1}. ${x}`).join('\n'));
    },
  },
  {
    name: 'bagitim',
    aliases: ['tim'],
    category: 'tools',
    description: 'Bagi daftar nama menjadi N tim secara acak (.bagitim <jumlah_tim> <nama1, nama2, ...>)',
    async execute({ args, reply }) {
      const n = Number.parseInt(args[0], 10);
      const rest = args.slice(1).join(' ');
      const names = rest.split(/[,;\n]/).map((s) => s.trim()).filter(Boolean);
      if (!n || n < 2 || names.length < n) return reply('Gunakan: `.bagitim 2 Andi, Budi, Citra, Dedi`');
      for (let i = names.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [names[i], names[j]] = [names[j], names[i]];
      }
      const teams = Array.from({ length: n }, () => []);
      names.forEach((name, idx) => teams[idx % n].push(name));
      await reply(teams.map((t, i) => `*Tim ${i + 1}:* ${t.join(', ')}`).join('\n'));
    },
  },
  {
    name: 'boldtext',
    aliases: ['tebalteks'],
    category: 'tools',
    description: 'Ubah teks ke gaya Unicode Bold Serif (.boldtext <teks>)',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) return reply('Gunakan: `.boldtext <teks>`');
      await reply(mapUnicode(rawArgs, 0x1d400, 0x1d41a));
    },
  },
  {
    name: 'italictext',
    aliases: ['sansitalic'],
    category: 'tools',
    description: 'Ubah teks ke gaya Unicode Sans Italic (.italictext <teks>)',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) return reply('Gunakan: `.italictext <teks>`');
      await reply(mapUnicode(rawArgs, 0x1d608, 0x1d622));
    },
  },
  {
    name: 'mono',
    aliases: ['fullwidth'],
    category: 'tools',
    description: 'Ubah teks ke gaya Unicode Monospace (.mono <teks>)',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) return reply('Gunakan: `.mono <teks>`');
      await reply(mapUnicode(rawArgs, 0x1d670, 0x1d68a));
    },
  },
  {
    name: 'upsidedown',
    category: 'tools',
    description: 'Putar teks terbalik atas-bawah (.upsidedown <teks>)',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) return reply('Gunakan: `.upsidedown <teks>`');
      const out = [...rawArgs.toLowerCase()].reverse().map((c) => UPSIDE_MAP[c] || c).join('');
      await reply(out);
    },
  },
  {
    name: 'zalgo',
    category: 'tools',
    description: 'Ubah teks menjadi gaya Zalgo glitch (.zalgo <teks>)',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) return reply('Gunakan: `.zalgo <teks>`');
      const marks = ['\u030d', '\u030e', '\u0304', '\u0305', '\u033f', '\u0311', '\u0306', '\u0310', '\u0352', '\u0357'];
      const out = [...rawArgs].map((c) => c + marks[Math.floor(Math.random() * marks.length)] + marks[Math.floor(Math.random() * marks.length)]).join('');
      await reply(out);
    },
  },
  {
    name: 'leet',
    aliases: ['alay'],
    category: 'tools',
    description: 'Ubah teks ke gaya 1337 / leetspeak (.leet <teks>)',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) return reply('Gunakan: `.leet <teks>`');
      await reply([...rawArgs].map((c) => LEET_MAP[c.toLowerCase()] || c).join(''));
    },
  },
  {
    name: 'vigenere',
    category: 'tools',
    description: 'Enkripsi/dekripsi Vigenere cipher (.vigenere <enc|dec> <kunci> <teks>)',
    async execute({ args, reply }) {
      const mode = (args[0] || '').toLowerCase();
      const key = (args[1] || '').toLowerCase().replace(/[^a-z]/g, '');
      const text = args.slice(2).join(' ');
      if (!['enc', 'dec'].includes(mode) || !key || !text) {
        return reply('Gunakan: `.vigenere enc kunci halo dunia` atau `.vigenere dec kunci ...`');
      }
      let ki = 0;
      const out = [...text].map((ch) => {
        const lower = ch.toLowerCase();
        if (lower < 'a' || lower > 'z') return ch;
        const shift = key.charCodeAt(ki++ % key.length) - 97;
        const base = ch === lower ? 97 : 65;
        const pos = ch.charCodeAt(0) - base;
        const next = mode === 'enc' ? (pos + shift) % 26 : (pos - shift + 26) % 26;
        return String.fromCharCode(base + next);
      }).join('');
      await reply(`*Vigenere (${mode.toUpperCase()})*\n${out}`);
    },
  },
  {
    name: 'lorem',
    category: 'tools',
    description: 'Generate teks placeholder Lorem Ipsum (.lorem [jumlah_paragraf 1-5])',
    async execute({ args, reply }) {
      const n = Math.min(5, Math.max(1, Number.parseInt(args[0] || '1', 10) || 1));
      const p = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.';
      await reply(Array.from({ length: n }, () => p).join('\n\n'));
    },
  },
  {
    name: 'regextest',
    aliases: ['regex'],
    category: 'tools',
    description: 'Uji pola RegEx terhadap teks (.regextest <pola>|<teks>)',
    async execute({ rawArgs, reply }) {
      const idx = rawArgs.indexOf('|');
      if (idx === -1) return reply('Gunakan: `.regextest \\d+|Order 123 dan 456`');
      const pattern = rawArgs.slice(0, idx).trim();
      const sample = rawArgs.slice(idx + 1).trim();
      try {
        const re = new RegExp(pattern, 'g');
        const matches = [...sample.matchAll(re)].map((m) => m[0]);
        await reply(`*Regex Test*\nPola: \`/${pattern}/g\`\nCocok (${matches.length}): ${matches.length ? matches.map((m) => `\`${m}\``).join(', ') : '_Tidak ada_'}`);
      } catch (err) {
        await reply(`Regex tidak valid: ${err.message}`);
      }
    },
  },
  {
    name: 'urlparse',
    category: 'tools',
    description: 'Urai komponen URL (protocol, host, path, query) (.urlparse <url>)',
    async execute({ rawArgs, reply }) {
      try {
        const u = new URL(rawArgs.trim());
        const params = [...u.searchParams.entries()].map(([k, v]) => `  • ${k} = ${v}`).join('\n');
        await reply(`*URL Parser*\n• Protocol: ${u.protocol}\n• Host: ${u.host}\n• Path: ${u.pathname}\n• Hash: ${u.hash || '-'}\n• Query:\n${params || '  (kosong)'}`);
      } catch {
        await reply('Masukkan URL valid (diawali http:// atau https://).');
      }
    },
  },
  {
    name: 'checksum',
    category: 'tools',
    description: 'Hitung MD5, SHA1, dan SHA256 dari teks (.checksum <teks>)',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) return reply('Gunakan: `.checksum <teks>`');
      const md5 = crypto.createHash('md5').update(rawArgs).digest('hex');
      const sha1 = crypto.createHash('sha1').update(rawArgs).digest('hex');
      const sha256 = crypto.createHash('sha256').update(rawArgs).digest('hex');
      await reply(`*Checksum*\n• MD5:\n\`${md5}\`\n• SHA1:\n\`${sha1}\`\n• SHA256:\n\`${sha256}\``);
    },
  },
  {
    name: 'bytes',
    aliases: ['ukuranfile'],
    category: 'tools',
    description: 'Konversi ukuran byte ke KB, MB, GB, TB (.bytes <angka_byte>)',
    async execute({ args, reply }) {
      const b = Number(args[0]);
      if (Number.isNaN(b) || b < 0) return reply('Gunakan: `.bytes 1048576`');
      await reply(
        `*Konversi Ukuran Data*\n` +
        `• Bytes: ${b.toLocaleString('id-ID')} B\n` +
        `• KB: ${(b / 1024).toFixed(2)} KB\n` +
        `• MB: ${(b / 1024 ** 2).toFixed(4)} MB\n` +
        `• GB: ${(b / 1024 ** 3).toFixed(6)} GB`
      );
    },
  },
  {
    name: 'cron',
    category: 'tools',
    description: 'Jelaskan ekspresi cron 5-field (.cron <m h dom mon dow>)',
    async execute({ args, reply }) {
      if (args.length < 5) return reply('Gunakan: `.cron 0 8 * * 1-5`');
      const [min, hour, dom, mon, dow] = args;
      await reply(`*Cron Breakdown*\nEkspresi: \`${min} ${hour} ${dom} ${mon} ${dow}\`\n• Menit: \`${min}\`\n• Jam: \`${hour}\`\n• Tanggal: \`${dom}\`\n• Bulan: \`${mon}\`\n• Hari (0=Min..6=Sab): \`${dow}\``);
    },
  },
  {
    name: 'subnet',
    category: 'tools',
    description: 'Hitung jumlah host dari prefix CIDR IPv4 (.subnet <1-32>)',
    async execute({ args, reply }) {
      const cidr = Number.parseInt((args[0] || '').replace('/', ''), 10);
      if (Number.isNaN(cidr) || cidr < 1 || cidr > 32) return reply('Gunakan: `.subnet 24`');
      const total = 2 ** (32 - cidr);
      const usable = cidr >= 31 ? total : total - 2;
      const maskInt = (0xffffffff << (32 - cidr)) >>> 0;
      const mask = [24, 16, 8, 0].map((s) => (maskInt >>> s) & 255).join('.');
      await reply(`*IPv4 Subnet /${cidr}*\n• Netmask: \`${mask}\`\n• Total IP: *${total.toLocaleString('id-ID')}*\n• Usable Host: *${usable.toLocaleString('id-ID')}*`);
    },
  },
  {
    name: 'epoch',
    aliases: ['timestamp'],
    category: 'tools',
    description: 'Konversi epoch timestamp ke tanggal atau tampilkan epoch sekarang',
    async execute({ args, reply }) {
      if (!args[0]) {
        const now = Math.floor(Date.now() / 1000);
        return reply(`*Epoch Sekarang*\nDetik: \`${now}\`\nMilidetik: \`${Date.now()}\`\nISO: ${new Date().toISOString()}`);
      }
      const num = Number(args[0]);
      if (Number.isNaN(num)) return reply('Masukkan angka epoch yang valid.');
      const ms = num > 1e12 ? num : num * 1000;
      const d = new Date(ms);
      await reply(`*Konversi Epoch*\nInput: \`${num}\`\nUTC: ${d.toUTCString()}\nWIB: ${d.toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })}`);
    },
  },
  {
    name: 'countdown',
    aliases: ['hitungmundur'],
    category: 'tools',
    description: 'Hitung mundur ke tanggal target (.countdown <YYYY-MM-DD>)',
    async execute({ args, reply }) {
      const d = new Date(args[0]);
      if (!args[0] || Number.isNaN(d.getTime())) return reply('Gunakan: `.countdown 2027-01-01`');
      const diff = d.getTime() - Date.now();
      const abs = Math.abs(diff);
      const days = Math.floor(abs / 86400000);
      const hours = Math.floor((abs % 86400000) / 3600000);
      await reply(`*Hitung Mundur (${args[0]})*\n${diff >= 0 ? 'Tersisa' : 'Sudah berlalu'}: *${days} hari ${hours} jam*`);
    },
  },
  {
    name: 'tambahhari',
    category: 'tools',
    description: 'Tambah/kurangi hari dari tanggal (.tambahhari <YYYY-MM-DD|today> <jumlah_hari>)',
    async execute({ args, reply }) {
      const base = !args[0] || args[0] === 'today' ? new Date() : new Date(args[0]);
      const delta = Number.parseInt(args[1], 10);
      if (Number.isNaN(base.getTime()) || Number.isNaN(delta)) return reply('Gunakan: `.tambahhari today 30` atau `.tambahhari 2026-12-06 -7`');
      const res = new Date(base.getTime() + delta * 86400000);
      await reply(`*Kalkulator Tanggal*\nAwal: ${base.toISOString().slice(0, 10)}\nSelisih: ${delta >= 0 ? '+' : ''}${delta} hari\nHasil: *${res.toISOString().slice(0, 10)}*`);
    },
  },
  {
    name: 'jamdunia',
    aliases: ['zonawaktu'],
    category: 'tools',
    description: 'Tampilkan waktu saat ini di berbagai zona waktu dunia',
    async execute({ reply }) {
      const now = new Date();
      const zones = [
        ['🇮🇩 Jakarta (WIB)', 'Asia/Jakarta'],
        ['🇮🇩 Makassar (WITA)', 'Asia/Makassar'],
        ['🇮🇩 Jayapura (WIT)', 'Asia/Jayapura'],
        ['🇸🇦 Makkah', 'Asia/Riyadh'],
        ['🇯🇵 Tokyo', 'Asia/Tokyo'],
        ['🇬🇧 London', 'Europe/London'],
        ['🇺🇸 New York', 'America/New_York'],
      ];
      const lines = zones.map(([label, tz]) => `• ${label}: *${now.toLocaleTimeString('id-ID', { timeZone: tz, hour: '2-digit', minute: '2-digit' })}*`);
      await reply(`*Jam Dunia*\n${lines.join('\n')}`);
    },
  },
];
