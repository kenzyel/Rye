import crypto from 'node:crypto';
import { evaluateMath } from '../../utils/math-eval.js';

const LINEAR_UNITS = {
  // Length (base: meter)
  mm: { group: 'length', factor: 0.001 },
  cm: { group: 'length', factor: 0.01 },
  m: { group: 'length', factor: 1 },
  km: { group: 'length', factor: 1000 },
  // Mass (base: gram)
  mg: { group: 'mass', factor: 0.001 },
  g: { group: 'mass', factor: 1 },
  kg: { group: 'mass', factor: 1000 },
  // Data (base: byte)
  b: { group: 'data', factor: 1 },
  kb: { group: 'data', factor: 1024 },
  mb: { group: 'data', factor: 1024 ** 2 },
  gb: { group: 'data', factor: 1024 ** 3 },
};

export function convertUnit(value, fromRaw, toRaw) {
  const from = String(fromRaw || '').toLowerCase();
  const to = String(toRaw || '').toLowerCase();

  if (['c', 'f', 'k'].includes(from) && ['c', 'f', 'k'].includes(to)) {
    let celsius = value;
    if (from === 'f') celsius = ((value - 32) * 5) / 9;
    else if (from === 'k') celsius = value - 273.15;

    if (to === 'c') return celsius;
    if (to === 'f') return (celsius * 9) / 5 + 32;
    return celsius + 273.15;
  }

  const src = LINEAR_UNITS[from];
  const dst = LINEAR_UNITS[to];
  if (!src || !dst || src.group !== dst.group) {
    return null;
  }
  return (value * src.factor) / dst.factor;
}

export const plugins = [
  {
    name: 'calc',
    aliases: ['kalkulator'],
    category: 'tools',
    permission: 'tools.use',
    description: 'Kalkulator matematika aman (+ - * / % ^)',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) {
        await reply('Format: .calc <ekspresi>\nContoh: .calc (12 + 8) * 3 / 2');
        return;
      }
      const result = evaluateMath(rawArgs);
      await reply(`Hasil: *${result}*`);
    },
  },
  {
    name: 'convert',
    aliases: ['konversi'],
    category: 'tools',
    permission: 'tools.use',
    description: 'Konversi satuan (panjang, berat, suhu, data)',
    async execute({ args, reply }) {
      const [numRaw, from, to] = args;
      const value = Number(numRaw);
      if (!numRaw || Number.isNaN(value) || !from || !to) {
        await reply('Format: .convert <angka> <dari> <ke>\nContoh: .convert 100 c f | .convert 2.5 gb mb');
        return;
      }
      const result = convertUnit(value, from, to);
      if (result === null) {
        await reply(`Konversi dari '${from}' ke '${to}' tidak didukung.`);
        return;
      }
      await reply(`${value} ${from.toUpperCase()} = *${Number(result.toFixed(4))} ${to.toUpperCase()}*`);
    },
  },
  {
    name: 'time',
    aliases: ['waktu', 'jam'],
    category: 'tools',
    permission: 'tools.use',
    description: 'Tampilkan waktu WIB, WITA, WIT, dan UTC saat ini',
    async execute({ reply }) {
      const now = new Date();
      const fmt = (tz) =>
        new Intl.DateTimeFormat('id-ID', {
          dateStyle: 'medium',
          timeStyle: 'medium',
          timeZone: tz,
        }).format(now);

      await reply(
        [
          '*Informasi Waktu*',
          `WIB: ${fmt('Asia/Jakarta')}`,
          `WITA: ${fmt('Asia/Makassar')}`,
          `WIT: ${fmt('Asia/Jayapura')}`,
          `UTC: ${fmt('UTC')}`,
        ].join('\n')
      );
    },
  },
  {
    name: 'text',
    category: 'tools',
    permission: 'tools.use',
    description: 'Pengolah teks (upper, lower, reverse, count)',
    async execute({ args, reply }) {
      const mode = args[0]?.toLowerCase();
      const content = args.slice(1).join(' ');
      if (!mode || !content) {
        await reply('Format: .text <upper|lower|reverse|count> <teks>');
        return;
      }
      if (mode === 'upper') await reply(content.toUpperCase());
      else if (mode === 'lower') await reply(content.toLowerCase());
      else if (mode === 'reverse') await reply([...content].reverse().join(''));
      else if (mode === 'count') {
        const words = content.trim().split(/\s+/).length;
        await reply(`Karakter: ${content.length} | Kata: ${words}`);
      } else {
        await reply('Mode tidak dikenal. Pilih: upper, lower, reverse, count.');
      }
    },
  },
  {
    name: 'b64',
    aliases: ['base64'],
    category: 'tools',
    permission: 'tools.use',
    description: 'Encode atau decode Base64',
    async execute({ args, reply }) {
      const action = args[0]?.toLowerCase();
      const input = args.slice(1).join(' ');
      if (!action || !input) {
        await reply('Format: .b64 <enc|dec> <teks>');
        return;
      }
      if (action === 'enc') {
        await reply(Buffer.from(input, 'utf8').toString('base64'));
      } else if (action === 'dec') {
        await reply(Buffer.from(input, 'base64').toString('utf8'));
      } else {
        await reply('Gunakan `enc` atau `dec`.');
      }
    },
  },
  {
    name: 'hash',
    category: 'tools',
    permission: 'tools.use',
    description: 'Buat hash sha256 atau md5 dari teks',
    async execute({ args, reply }) {
      const algo = args[0]?.toLowerCase();
      const input = args.slice(1).join(' ');
      if (!['sha256', 'md5'].includes(algo) || !input) {
        await reply('Format: .hash <sha256|md5> <teks>');
        return;
      }
      await reply(crypto.createHash(algo).update(input, 'utf8').digest('hex'));
    },
  },
  {
    name: 'json',
    category: 'tools',
    permission: 'tools.use',
    description: 'Validasi dan rapikan format JSON',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) {
        await reply('Format: .json <teks json>');
        return;
      }
      try {
        const parsed = JSON.parse(rawArgs);
        await reply(`\`\`\`json\n${JSON.stringify(parsed, null, 2)}\n\`\`\``);
      } catch (err) {
        await reply(`JSON tidak valid: ${err.message}`);
      }
    },
  },
  {
    name: 'uuid',
    category: 'tools',
    permission: 'tools.use',
    description: 'Generate UUID v4 acak',
    async execute({ reply }) {
      await reply(crypto.randomUUID());
    },
  },
  {
    name: 'translate',
    aliases: ['tr'],
    category: 'tools',
    permission: 'tools.use',
    cooldownMs: 2000,
    description: 'Terjemahkan teks ke bahasa target menggunakan AI',
    async execute({ args, reply, user, aiService }) {
      const targetLang = args[0];
      const text = args.slice(1).join(' ');
      if (!targetLang || !text) {
        await reply('Format: .translate <bahasa_target> <teks>\nContoh: .tr English Selamat pagi');
        return;
      }
      const res = await aiService.chat({
        userId: user?.id ?? null,
        messages: [
          {
            role: 'system',
            content: `Terjemahkan teks berikut ke bahasa ${targetLang}. Berikan hasil terjemahan saja tanpa penjelasan tambahan.`,
          },
          { role: 'user', content: text },
        ],
      });
      await reply(res.text);
    },
  },
  {
    name: 'summarize',
    aliases: ['rangkum'],
    category: 'tools',
    permission: 'tools.use',
    cooldownMs: 2000,
    description: 'Rangkum teks panjang menjadi poin ringkas menggunakan AI',
    async execute({ rawArgs, reply, user, aiService }) {
      if (!rawArgs) {
        await reply('Format: .summarize <teks panjang>');
        return;
      }
      const res = await aiService.chat({
        userId: user?.id ?? null,
        messages: [
          {
            role: 'system',
            content: 'Rangkum teks berikut secara ringkas, jelas, dan dalam poin-poin utama.',
          },
          { role: 'user', content: rawArgs },
        ],
      });
      await reply(res.text);
    },
  },
];
