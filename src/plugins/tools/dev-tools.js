const HTTP_CODES = {
  200: 'OK — Permintaan berhasil.',
  201: 'Created — Sumber daya berhasil dibuat.',
  204: 'No Content — Berhasil tanpa body respons.',
  301: 'Moved Permanently — Pengalihan permanen.',
  302: 'Found — Pengalihan sementara.',
  400: 'Bad Request — Permintaan tidak valid.',
  401: 'Unauthorized — Membutuhkan autentikasi.',
  403: 'Forbidden — Akses ditolak.',
  404: 'Not Found — Sumber daya tidak ditemukan.',
  429: 'Too Many Requests — Terkena rate limit.',
  500: 'Internal Server Error — Kesalahan internal server.',
  502: 'Bad Gateway — Respons upstream tidak valid.',
  503: 'Service Unavailable — Layanan sedang tidak tersedia.',
  504: 'Gateway Timeout — Upstream terlalu lama merespons.',
};

function splitWords(text) {
  return String(text || '')
    .trim()
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean);
}

export const plugins = [
  {
    name: 'urlencode',
    category: 'tools',
    permission: 'tools.use',
    description: 'Encode teks menjadi format URL',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) return reply('Format: .urlencode <teks>');
      await reply(encodeURIComponent(rawArgs));
    },
  },
  {
    name: 'urldecode',
    category: 'tools',
    permission: 'tools.use',
    description: 'Decode teks berformat URL',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) return reply('Format: .urldecode <teks>');
      try {
        await reply(decodeURIComponent(rawArgs));
      } catch {
        await reply('Format URL encoded tidak valid.');
      }
    },
  },
  {
    name: 'hex',
    category: 'tools',
    permission: 'tools.use',
    description: 'Konversi teks ke heksadesimal',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) return reply('Format: .hex <teks>');
      await reply(Buffer.from(rawArgs, 'utf8').toString('hex'));
    },
  },
  {
    name: 'unhex',
    category: 'tools',
    permission: 'tools.use',
    description: 'Konversi heksadesimal kembali ke teks UTF-8',
    async execute({ rawArgs, reply }) {
      if (!rawArgs || !/^[0-9a-fA-F]+$/.test(rawArgs.replace(/\s+/g, ''))) {
        return reply('Format: .unhex <hex_string>');
      }
      await reply(Buffer.from(rawArgs.replace(/\s+/g, ''), 'hex').toString('utf8'));
    },
  },
  {
    name: 'slug',
    category: 'tools',
    permission: 'tools.use',
    description: 'Ubah judul menjadi URL slug',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) return reply('Format: .slug <judul artikel>');
      await reply(splitWords(rawArgs).join('-').toLowerCase());
    },
  },
  {
    name: 'camelcase',
    category: 'tools',
    permission: 'tools.use',
    description: 'Ubah teks ke format camelCase',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) return reply('Format: .camelcase <teks>');
      const w = splitWords(rawArgs).map((s) => s.toLowerCase());
      await reply(w.map((s, i) => (i === 0 ? s : s[0].toUpperCase() + s.slice(1))).join(''));
    },
  },
  {
    name: 'snakecase',
    category: 'tools',
    permission: 'tools.use',
    description: 'Ubah teks ke format snake_case',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) return reply('Format: .snakecase <teks>');
      await reply(splitWords(rawArgs).join('_').toLowerCase());
    },
  },
  {
    name: 'kebabcase',
    category: 'tools',
    permission: 'tools.use',
    description: 'Ubah teks ke format kebab-case',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) return reply('Format: .kebabcase <teks>');
      await reply(splitWords(rawArgs).join('-').toLowerCase());
    },
  },
  {
    name: 'titlecase',
    category: 'tools',
    permission: 'tools.use',
    description: 'Ubah teks ke format Title Case',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) return reply('Format: .titlecase <teks>');
      await reply(
        rawArgs.replace(/\b\w/g, (c) => c.toUpperCase())
      );
    },
  },
  {
    name: 'palindrom',
    category: 'tools',
    permission: 'tools.use',
    description: 'Cek apakah kata/kalimat merupakan palindrom',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) return reply('Format: .palindrom <kata/kalimat>');
      const norm = rawArgs.toLowerCase().replace(/[^a-z0-9]/g, '');
      const rev = [...norm].reverse().join('');
      await reply(`"${rawArgs}" ${norm && norm === rev ? 'adalah PALINDROM ✅' : 'BUKAN palindrom ❌'}.`);
    },
  },
  {
    name: 'jwt',
    category: 'tools',
    permission: 'tools.use',
    description: 'Decode header & payload token JWT (tanpa verifikasi signature)',
    async execute({ args, reply }) {
      const token = args[0];
      const parts = String(token || '').split('.');
      if (parts.length < 2) return reply('Format: .jwt <token_jwt>');
      try {
        const header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'));
        const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
        await reply(`*JWT Decoded*\nHeader:\n\`${JSON.stringify(header)}\`\nPayload:\n\`\`\`json\n${JSON.stringify(payload, null, 2)}\n\`\`\``);
      } catch {
        await reply('Token JWT tidak dapat di-decode.');
      }
    },
  },
  {
    name: 'unixtime',
    aliases: ['epoch', 'timestamp'],
    category: 'tools',
    permission: 'tools.use',
    description: 'Konversi timestamp Unix ke ISO/WIB atau tampilkan epoch sekarang',
    async execute({ args, reply }) {
      const val = args[0] ? Number(args[0]) : Math.floor(Date.now() / 1000);
      if (Number.isNaN(val)) return reply('Format: .unixtime [angka_detik]');
      const ms = val > 1e12 ? val : val * 1000;
      const dt = new Date(ms);
      await reply(`*Unix Timestamp*\nEpoch (detik): \`${Math.floor(ms / 1000)}\`\nUTC: ${dt.toISOString()}`);
    },
  },
  {
    name: 'chmod',
    category: 'tools',
    permission: 'tools.use',
    description: 'Konversi kode chmod oktal ke simbolik (.chmod 755)',
    async execute({ args, reply }) {
      const code = String(args[0] || '').trim();
      if (!/^[0-7]{3}$/.test(code)) return reply('Format: .chmod <3 digit 0-7> (contoh: .chmod 755)');
      const bits = ['---', '--x', '-w-', '-wx', 'r--', 'r-x', 'rw-', 'rwx'];
      const sym = [...code].map((d) => bits[Number(d)]).join('');
      await reply(`chmod *${code}* = \`${sym}\` (Owner: ${bits[code[0]]}, Group: ${bits[code[1]]}, Other: ${bits[code[2]]})`);
    },
  },
  {
    name: 'httpstatus',
    category: 'tools',
    permission: 'tools.use',
    description: 'Penjelasan kode status HTTP (.httpstatus 404)',
    async execute({ args, reply }) {
      const code = Number.parseInt(args[0], 10);
      if (!HTTP_CODES[code]) {
        return reply(`Kode tersedia: ${Object.keys(HTTP_CODES).join(', ')}`);
      }
      await reply(`*HTTP ${code}*\n${HTTP_CODES[code]}`);
    },
  },
  {
    name: 'mock',
    category: 'tools',
    permission: 'tools.use',
    description: 'Ubah teks menjadi gaya sPoNgEbOb MoCkInG',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) return reply('Format: .mock <teks>');
      const out = [...rawArgs].map((c, i) => (i % 2 ? c.toUpperCase() : c.toLowerCase())).join('');
      await reply(out);
    },
  },
];
