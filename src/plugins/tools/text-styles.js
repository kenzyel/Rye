const NORMAL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const STYLES = {
  Bold: [...'𝗔𝗕𝗖𝗗𝗘𝗙𝗚𝗛𝗜𝗝𝗞𝗟𝗠𝗡𝗢𝗣𝗤𝗥𝗦𝗧𝗨𝗩𝗪𝗫𝗬𝗭𝗮𝗯𝗰𝗱𝗲𝗳𝗴𝗵𝗶𝗷𝗸𝗹𝗺𝗻𝗼𝗽𝗾𝗿𝘀𝘁𝘂𝘃𝘄𝘅𝘆𝘇𝟬𝟭𝟮𝟯𝟰𝟱𝟲𝟳𝟴𝟵'],
  Italic: [...'𝘈𝘉𝘊𝘋𝘌𝘍𝘎𝘏𝘐𝘑𝘒𝘓𝘔𝘕𝘖𝘗𝘘𝘙𝘚𝘛𝘜𝘝𝘞𝘟𝘠𝘡𝘢𝘣𝘤𝘥𝘦𝘧𝘨𝘩𝘪𝘫𝘬𝘭𝘮𝘯𝘰𝘱𝘲𝘳𝘴𝘵𝘶𝘷𝘸𝘹𝘺𝘻0123456789'],
  Mono: [...'𝙰𝙱𝙲𝙳𝙴𝙵𝙶𝙷𝙸𝙹𝙺𝙻𝙼𝙽𝙾𝙿𝚀𝚁𝚂𝚃𝚄𝚅𝚆𝚇𝚈𝚉𝚊𝚋𝚌𝚍𝚎𝚏𝚐𝚑𝚒𝚓𝚔𝚕𝚖𝚗𝚘𝚙𝚚𝚛𝚜𝚝𝚞𝚟𝚠𝚡𝚢𝚣𝟶𝟷𝟸𝟹𝟺𝟻𝟼𝟽𝟾𝟿'],
  Fullwidth: [...'ＡＢＣＤＥＦＧＨＩＪＫＬＭＮＯＰＱＲＳＴＵＶＷＸＹＺａｂｃｄｅｆｇｈｉｊｋｌｍｎｏｐｑｒｓｔｕｖｗｘｙｚ０１２３４５６７８９'],
};

function mapStyle(text, targetChars) {
  return [...text]
    .map((ch) => {
      const idx = NORMAL.indexOf(ch);
      return idx >= 0 ? targetChars[idx] : ch;
    })
    .join('');
}

export function renderCalendar(year, month) {
  const names = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
  ];
  const firstDay = new Date(year, month - 1, 1).getDay();
  const daysInMonth = new Date(year, month, 0).getDate();
  const lines = [`   ${names[month - 1]} ${year}`, 'Mg Sn Sl Rb Km Jm Sb'];
  let row = '   '.repeat(firstDay);
  for (let d = 1; d <= daysInMonth; d++) {
    row += String(d).padStart(2, ' ') + ' ';
    if ((firstDay + d) % 7 === 0 || d === daysInMonth) {
      lines.push(row.trimEnd());
      row = '';
    }
  }
  return `\`\`\`\n${lines.join('\n')}\n\`\`\``;
}

export const plugins = [
  {
    name: 'fancy',
    aliases: ['font', 'fontstyle', 'gaya'],
    category: 'tools',
    permission: 'tools.use',
    description: 'Ubah teks ke berbagai gaya font Unicode keren (.fancy <teks>)',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) return reply('Format: .fancy <teks>');
      const out = Object.entries(STYLES)
        .map(([label, chars]) => `*${label}:* ${mapStyle(rawArgs, chars)}`)
        .join('\n');
      await reply(out);
    },
  },
  {
    name: 'readmore',
    aliases: ['selengkapnya'],
    category: 'tools',
    permission: 'tools.use',
    description: 'Buat pesan WhatsApp dengan tombol Baca Selengkapnya (.readmore depan | belakang)',
    async execute({ rawArgs, reply }) {
      const [front, ...backParts] = String(rawArgs || '').split('|');
      const back = backParts.join('|').trim();
      if (!front?.trim() || !back) {
        return reply('Format: .readmore teks depan | teks tersembunyi');
      }
      const spacer = String.fromCharCode(8206).repeat(4001);
      await reply(`${front.trim()}${spacer}${back}`);
    },
  },
  {
    name: 'acakbaris',
    aliases: ['acakurutan'],
    category: 'tools',
    permission: 'tools.use',
    description: 'Acak urutan baris teks (.acakbaris baris1\\nbaris2)',
    async execute({ rawArgs, reply }) {
      const lines = String(rawArgs || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      if (lines.length < 2) return reply('Masukkan minimal 2 baris teks.');
      const shuffled = [...lines].sort(() => Math.random() - 0.5);
      await reply(shuffled.join('\n'));
    },
  },
  {
    name: 'sortir',
    aliases: ['urutkan'],
    category: 'tools',
    permission: 'tools.use',
    description: 'Urutkan baris teks secara alfabetis A–Z',
    async execute({ rawArgs, reply }) {
      const lines = String(rawArgs || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      if (lines.length < 2) return reply('Masukkan minimal 2 baris teks.');
      await reply([...lines].sort((a, b) => a.localeCompare(b)).join('\n'));
    },
  },
  {
    name: 'hapusdupe',
    category: 'tools',
    permission: 'tools.use',
    description: 'Hapus baris duplikat dari daftar teks',
    async execute({ rawArgs, reply }) {
      const lines = String(rawArgs || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      if (lines.length === 0) return reply('Masukkan daftar baris teks.');
      await reply([...new Set(lines)].join('\n'));
    },
  },
  {
    name: 'wame',
    aliases: ['whatsappme'],
    category: 'tools',
    permission: 'tools.use',
    description: 'Buat tautan langsung wa.me (.wame <nomor> [pesan])',
    async execute({ args, reply }) {
      const num = String(args[0] || '').replace(/\D/g, '');
      if (!num || num.length < 8) return reply('Format: .wame 628xxx [pesan opsional]');
      const text = args.slice(1).join(' ');
      const url = text
        ? `https://wa.me/${num}?text=${encodeURIComponent(text)}`
        : `https://wa.me/${num}`;
      await reply(`*Link WhatsApp:*\n${url}`);
    },
  },
  {
    name: 'kalender',
    aliases: ['calendar'],
    category: 'tools',
    permission: 'tools.use',
    description: 'Tampilkan kalender bulan ini atau bulan tertentu (.kalender [bulan] [tahun])',
    async execute({ args, reply }) {
      const now = new Date();
      const month = Math.max(1, Math.min(12, Number.parseInt(args[0], 10) || now.getMonth() + 1));
      const year = Number.parseInt(args[1], 10) || now.getFullYear();
      await reply(renderCalendar(year, month));
    },
  },
];
