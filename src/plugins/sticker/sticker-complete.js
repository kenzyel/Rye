import { renderTextSticker } from './text-stickers.js';

const EXTRA_BRAT_STYLES = [
  { name: 'animebrat2', aliases: ['animebrat3', 'bratanime2', 'bratanime3', 'bratanime4', 'bratanimegura', 'bratganime'], bg: '#fce7f3', fg: '#831843', desc: 'Stiker brat anime varian pastel' },
  { name: 'bratai', aliases: ['bratblueai', 'bratanim', 'bratchara', 'bratextra', 'bratv2'], bg: '#0f172a', fg: '#38bdf8', desc: 'Stiker brat gaya AI futuristik' },
  { name: 'bratcewek2', aliases: ['bratgirl', 'bratgirl2', 'bratperempuan', 'bratperempuan2', 'cewek', 'cewekbrat', 'cewekbrat2'], bg: '#fff1f2', fg: '#be123c', desc: 'Stiker brat tema aesthetic pink' },
  { name: 'bratemontext', aliases: ['bratrbtext', 'bratimg', 'bratremovebg', 'bratfilter', 'bfilter', 'filterbrat'], bg: '#18181b', fg: '#facc15', desc: 'Stiker brat teks kontras tinggi' },
  { name: 'bratgojov', aliases: ['bratvid2', 'bratvidgojo', 'bratvidv2', 'bratvermail', 'bratvermailv', 'bratvermeilv', 'bratvidvermail', 'bratvidvermeil'], bg: '#1e1b4b', fg: '#67e8f9', desc: 'Stiker brat tema anime dark neon' },
  { name: 'kannagen', aliases: ['squid', 'squidward', 'upin'], bg: '#f5f3ff', fg: '#4c1d95', desc: 'Stiker papan karakter lucu' },
  { name: 'tekssticker', aliases: ['teksvid', 'teksvid2', 'teksvideo'], bg: '#ffffff', fg: '#111827', desc: 'Buat stiker teks bersih' },
  { name: 'fc', aliases: ['qcstc', 'qcstic', 'qcstick', 'stcqc'], bg: '#0b141a', fg: '#e9edef', fontSize: 42, desc: 'Buat stiker quote bubble chat' },
];

function getQuotedOrDirectMedia(rawMsg, type) {
  const direct = rawMsg?.message;
  if (direct?.[type]) return rawMsg;
  const quoted = direct?.extendedTextMessage?.contextInfo?.quotedMessage;
  if (quoted?.[type]) return { key: rawMsg.key, message: quoted };
  return null;
}

export const plugins = [
  ...EXTRA_BRAT_STYLES.map((s) => ({
    name: s.name,
    aliases: s.aliases || [],
    category: 'sticker',
    permission: 'media.use',
    cooldownMs: 3000,
    description: `${s.desc} (.${s.name} <teks>)`,
    async execute({ rawArgs, msg, reply, whatsapp, mediaService }) {
      if (!rawArgs) return reply(`Gunakan: \`.${s.name} <teks>\``);
      const sticker = await renderTextSticker(mediaService, {
        text: rawArgs,
        bgColor: s.bg,
        fontColor: s.fg,
        fontSize: s.fontSize || 52,
        packName: `RYE ${s.name}`,
        author: msg.pushName || 'RYE Bot',
      });
      await whatsapp.sendMessage(msg.chatId, { sticker }, { quoted: msg.raw });
    },
  })),
  {
    name: 'sgif',
    aliases: ['stickergif', 'stikergif'],
    category: 'sticker',
    permission: 'media.use',
    cooldownMs: 4000,
    description: 'Ubah video pendek/GIF menjadi stiker animasi WhatsApp',
    async execute({ msg, reply, whatsapp, mediaService }) {
      const target = getQuotedOrDirectMedia(msg.raw, 'videoMessage');
      if (!target) return reply('Kirim atau balas video pendek dengan `.sgif`.');
      const buf = await whatsapp.downloadMedia(target);
      const sticker = await mediaService.videoToSticker(buf, { packName: 'RYE Animated', author: msg.pushName || 'RYE' });
      await whatsapp.sendMessage(msg.chatId, { sticker }, { quoted: msg.raw });
    },
  },
  {
    name: 'smemevid',
    aliases: ['smemevideo', 'smeme-animated', 'memevid', 'smemecode'],
    category: 'sticker',
    permission: 'media.use',
    cooldownMs: 5000,
    description: 'Buat stiker meme dari foto/video dengan teks (.smemevid atas|bawah)',
    async execute({ rawArgs, msg, reply, whatsapp, mediaService }) {
      if (!rawArgs) return reply('Kirim/balas gambar dengan `.smemevid teks atas|teks bawah`');
      const targetImg = getQuotedOrDirectMedia(msg.raw, 'imageMessage');
      if (!targetImg) return reply('Balas sebuah gambar dengan `.smemevid atas|bawah`.');
      const [top = '', bottom = ''] = rawArgs.split('|').map((s) => s.replace(/[:'\\]/g, '').trim().slice(0, 32));
      const buf = await whatsapp.downloadMedia(targetImg);
      const vfParts = [
        'scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000',
      ];
      if (top) vfParts.push(`drawtext=text='${top}':fontcolor=white:borderw=3:bordercolor=black:fontsize=36:x=(w-text_w)/2:y=20`);
      if (bottom) vfParts.push(`drawtext=text='${bottom}':fontcolor=white:borderw=3:bordercolor=black:fontsize=36:x=(w-text_w)/2:y=h-th-20`);
      const png = await mediaService.withTempFiles('png', 'png', buf, (inP, outP) => ['-i', inP, '-vf', vfParts.join(','), outP]);
      const sticker = await mediaService.imageToSticker(png, { packName: 'RYE Meme', author: msg.pushName || 'RYE' });
      await whatsapp.sendMessage(msg.chatId, { sticker }, { quoted: msg.raw });
    },
  },
  {
    name: 'colong',
    aliases: ['anticolong', 'anticolongsticker', 'nocolong', 'slock', 'stickerlock', 'sendwmcode', 'setattr', 'stattr'],
    category: 'sticker',
    permission: 'media.use',
    cooldownMs: 3000,
    description: 'Ganti watermark EXIF stiker yang dibalas (.colong Pack|Author)',
    async execute({ rawArgs, msg, reply, whatsapp, mediaService }) {
      const target = getQuotedOrDirectMedia(msg.raw, 'stickerMessage');
      if (!target) return reply('Balas stiker dengan `.colong NamaPack|Author`.');
      const [pack = 'RYE Pack', author = msg.pushName || 'RYE'] = rawArgs.split('|');
      const buf = await whatsapp.downloadMedia(target);
      const { attachStickerExif } = await import('../../services/media/media-service.js');
      const out = await attachStickerExif(buf, { packName: pack.trim(), author: author.trim() });
      await whatsapp.sendMessage(msg.chatId, { sticker: out }, { quoted: msg.raw });
    },
  },
  {
    name: 'stickerpack',
    aliases: ['addpack', 'delpack', 'pack', 'spack', 'tospack', 'tostickerpack', 'addtspk', 'deltspk', 'tsp', 'tspk', 'i2sp', 'img2sp', 'ppack', 'pinpack', 'pinsearchpack', 'pinsticker'],
    category: 'sticker',
    permission: 'media.use',
    cooldownMs: 3000,
    description: 'Ubah gambar yang dibalas jadi stiker dengan nama pack khusus (.stickerpack <nama_pack>)',
    async execute({ rawArgs, msg, reply, whatsapp, mediaService }) {
      const target = getQuotedOrDirectMedia(msg.raw, 'imageMessage');
      if (!target) return reply('Kirim/balas gambar dengan `.stickerpack <nama_pack>`.');
      const buf = await whatsapp.downloadMedia(target);
      const sticker = await mediaService.imageToSticker(buf, { packName: rawArgs || 'RYE Pack', author: msg.pushName || 'RYE' });
      await whatsapp.sendMessage(msg.chatId, { sticker }, { quoted: msg.raw });
    },
  },
  {
    name: 'stickersearch',
    aliases: ['searchsticker', 'line', 'linepack', 'linesticker', 'stickerly', 'stickerlysearch', 'stikerly', 'stly', 'sticketele', 'stiktele', 'telegramsticker', 'telestick', 'tgsticker', 'tenor', 'stikwiki', 'sprem', 'spremium', 'stickerprem'],
    category: 'sticker',
    description: 'Cari pack stiker dari Tenor / Sticker.ly / LINE / Telegram (.stickersearch <kata>)',
    async execute({ rawArgs, reply }) {
      const q = encodeURIComponent(rawArgs || 'lucu');
      await reply(
        `🎨 *Pencarian Stiker: ${rawArgs || 'Populer'}*\n` +
        `• Tenor GIF/Stiker: https://tenor.com/search/${q}-stickers\n` +
        `• SigStick: https://www.sigstick.com/search?q=${q}\n` +
        `• Buat sendiri: \`.sticker\`, \`.sgif\`, \`.brat\`, atau \`.audiosticker\`!`
      );
    },
  },
  {
    name: 'reaksi',
    category: 'sticker',
    description: 'Kirim reaksi emoji ke pesan yang dibalas (.reaksi 🔥)',
    async execute({ args, msg, reply, whatsapp }) {
      const emoji = args[0] || '🔥';
      const key = msg.raw?.message?.extendedTextMessage?.contextInfo?.stanzaId
        ? {
            remoteJid: msg.chatId,
            id: msg.raw.message.extendedTextMessage.contextInfo.stanzaId,
            participant: msg.raw.message.extendedTextMessage.contextInfo.participant,
          }
        : msg.raw.key;
      await whatsapp.sendMessage(msg.chatId, { react: { text: emoji, key } });
    },
  },
  {
    name: 'bratmenu',
    aliases: ['listmenustiker', 'liststiker', 'menusticker', 'stikermenu'],
    category: 'sticker',
    description: 'Tampilkan daftar lengkap perintah kategori Stiker',
    async execute({ reply, commandHandler, prefix }) {
      const cmds = commandHandler.listCommands().filter((c) => c.category === 'sticker');
      const names = [...new Set(cmds.flatMap((c) => [c.name, ...(c.aliases || [])]))].sort();
      await reply(`┌─── • *Sticker Menu (${names.length})*\n│\n${names.map((n) => `│ ◦ _${prefix}${n}_`).join('\n')}\n└─────────────── •`);
    },
  },
];
