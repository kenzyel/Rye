import { renderTextSticker } from './text-stickers.js';

const EXTRA_STICKER_STYLES = [
  { name: 'animebrat', bgColor: '#fdf2f8', fontColor: '#831843', desc: 'Stiker brat tema anime pink' },
  { name: 'brat2', bgColor: '#e2e8f0', fontColor: '#0f172a', desc: 'Stiker brat versi abu lembut' },
  { name: 'bratanime', bgColor: '#ede9fe', fontColor: '#4c1d95', desc: 'Stiker brat anime ungu' },
  { name: 'bratcewek', bgColor: '#fce7f3', fontColor: '#9d174d', desc: 'Stiker brat nuansa rose' },
  { name: 'bratgojo', bgColor: '#0f172a', fontColor: '#38bdf8', desc: 'Stiker brat tema Gojo (biru neon)' },
  { name: 'bratgura', bgColor: '#e0f2fe', fontColor: '#0369a1', desc: 'Stiker brat tema Gura (biru laut)' },
  { name: 'bratnezuko', bgColor: '#ffe4e6', fontColor: '#9f1239', desc: 'Stiker brat tema Nezuko (sakura)' },
  { name: 'bratpatrick', bgColor: '#fbcfe8', fontColor: '#be185d', desc: 'Stiker brat tema Patrick (pink cerah)' },
  { name: 'bratqiqi', bgColor: '#f3e8ff', fontColor: '#6b21a8', desc: 'Stiker brat tema Qiqi (lavender)' },
  { name: 'bratrb', bgColor: '#18181b', fontColor: '#f43f5e', desc: 'Stiker brat tema merah-hitam' },
  { name: 'bratsquidward', bgColor: '#ccfbf1', fontColor: '#115e59', desc: 'Stiker brat tema teal kalem' },
  { name: 'bratumaru', bgColor: '#ffedd5', fontColor: '#9a3412', desc: 'Stiker brat tema oranye hangat' },
  { name: 'bratvermeil', bgColor: '#2e1065', fontColor: '#f472b6', desc: 'Stiker brat tema ungu gelap' },
  { name: 'bratchika', bgColor: '#fdf2f8', fontColor: '#db2777', desc: 'Stiker brat tema pastel ceria' },
  { name: 'bratemon', bgColor: '#dbeafe', fontColor: '#1e40af', desc: 'Stiker brat tema biru klasik' },
  { name: 'bratf', bgColor: '#111827', fontColor: '#facc15', desc: 'Stiker brat kontras hitam-kuning' },
  { name: 'brathd', bgColor: '#ffffff', fontColor: '#000000', fontSize: 60, desc: 'Stiker brat teks besar HD' },
  { name: 'bratkarakter', bgColor: '#ecfccb', fontColor: '#365314', desc: 'Stiker brat hijau zaitun' },
  { name: 'bratkobato', bgColor: '#fef9c3', fontColor: '#713f12', desc: 'Stiker brat kuning lembut' },
  { name: 'bratmenhera', bgColor: '#1f2937', fontColor: '#f9a8d4', desc: 'Stiker brat dark pink' },
  { name: 'bratruromiya', bgColor: '#f1f5f9', fontColor: '#334155', desc: 'Stiker brat abu minimalis' },
  { name: 'bratkilua', bgColor: '#e0e7ff', fontColor: '#312e81', desc: 'Stiker brat tema Killua (indigo)' },
  { name: 'kanna', aliases: ['kannabrat'], bgColor: '#f5f3ff', fontColor: '#5b21b6', desc: 'Stiker papan teks tema Kanna' },
  { name: 'ryo', bgColor: '#1e3a8a', fontColor: '#fef08a', desc: 'Stiker teks tema Ryo biru-kuning' },
  { name: 'squidboard', bgColor: '#99f6e4', fontColor: '#134e4a', desc: 'Stiker papan tulisan Squidward' },
  { name: 'upinboard', bgColor: '#fef08a', fontColor: '#854d0e', desc: 'Stiker papan tulisan Upin' },
  { name: 'fakechat', aliases: ['quotechat'], bgColor: '#0b141a', fontColor: '#e9edef', fontSize: 42, desc: 'Stiker gelembung chat gelap' },
  { name: 'stikerteks2', bgColor: '#09090b', fontColor: '#ffffff', fontSize: 50, desc: 'Stiker teks putih di latar hitam' },
  { name: 'teksv2', bgColor: '#f8fafc', fontColor: '#1d4ed8', fontSize: 50, desc: 'Stiker teks biru di latar putih' },
  { name: 'bratcoffee', bgColor: '#451a03', fontColor: '#fef3c7', desc: 'Stiker brat tema kopi hangat' },
  { name: 'bratsky', bgColor: '#bae6fd', fontColor: '#0c4a6e', desc: 'Stiker brat tema langit biru' },
  { name: 'bratlime', bgColor: '#8ace00', fontColor: '#000000', desc: 'Stiker brat hijau lime klasik' },
  { name: 'bratcrimson', bgColor: '#450a0a', fontColor: '#fecaca', desc: 'Stiker brat merah marun' },
  { name: 'attp3', bgColor: '#1e1b4b', fontColor: '#f472b6', fontSize: 52, desc: 'Stiker teks ATTP gaya neon pink' },
  { name: 'iqc', aliases: ['iqc2'], bgColor: '#000000', fontColor: '#f8fafc', fontSize: 40, desc: 'Stiker kutipan gaya iPhone dark' },
  { name: 'iqc3', bgColor: '#ffffff', fontColor: '#111827', fontSize: 40, desc: 'Stiker kutipan gaya iPhone light' },
  { name: 'iqcmerah', bgColor: '#7f1d1d', fontColor: '#ffffff', fontSize: 40, desc: 'Stiker kutipan gaya merah tegas' },
  { name: 'iqcpink', bgColor: '#831843', fontColor: '#fbcfe8', fontSize: 40, desc: 'Stiker kutipan gaya pink elegan' },
  { name: 'bratvid', bgColor: '#8ace00', fontColor: '#000000', desc: 'Stiker brat teks tajam cepat' },
  { name: 'bratgif', bgColor: '#111827', fontColor: '#38bdf8', desc: 'Stiker brat tema neon biru' },
  { name: 'bratbahlil', bgColor: '#facc15', fontColor: '#1c1917', desc: 'Stiker brat kuning terang' },
  { name: 'bratemerald', bgColor: '#064e3b', fontColor: '#6ee7b7', desc: 'Stiker brat hijau zamrud' },
  { name: 'bratsilver', bgColor: '#d4d4d8', fontColor: '#18181b', desc: 'Stiker brat abu metalik' },
  { name: 'bratviolet', bgColor: '#4c1d95', fontColor: '#ddd6fe', desc: 'Stiker brat ungu violet' },
  { name: 'bratorange', bgColor: '#c2410c', fontColor: '#fff7ed', desc: 'Stiker brat oranye menyala' },
];

export const plugins = [
  ...EXTRA_STICKER_STYLES.map((s) => ({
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
        bgColor: s.bgColor,
        fontColor: s.fontColor,
        fontSize: s.fontSize || 54,
        packName: `RYE ${s.name}`,
        author: msg.pushName || 'RYE Bot',
      });
      await whatsapp.sendMessage(msg.chatId, { sticker }, { quoted: msg.raw });
    },
  })),
  {
    name: 'emix',
    aliases: ['emojimix', 'mixemoji'],
    category: 'sticker',
    permission: 'media.use',
    cooldownMs: 3000,
    description: 'Buat stiker kombinasi teks/emoji (.emix 😎+🔥)',
    async execute({ rawArgs, msg, reply, whatsapp, mediaService }) {
      if (!rawArgs) return reply('Gunakan: `.emix 😎 + 🔥`');
      const sticker = await renderTextSticker(mediaService, {
        text: rawArgs,
        bgColor: '#0f172a',
        fontColor: '#ffffff',
        fontSize: 64,
        packName: 'RYE EmojiMix',
        author: msg.pushName || 'RYE Bot',
      });
      await whatsapp.sendMessage(msg.chatId, { sticker }, { quoted: msg.raw });
    },
  },
  {
    name: 'stickerinfo',
    category: 'sticker',
    description: 'Inspect metadata stiker yang dibalas',
    async execute({ msg, reply }) {
      const quoted = msg.raw?.message?.extendedTextMessage?.contextInfo?.quotedMessage;
      const st = quoted?.stickerMessage;
      if (!st) return reply('Balas sebuah stiker dengan `.stickerinfo`.');
      await reply(
        `*Info Stiker*\n` +
        `• Animasi: ${st.isAnimated ? 'Ya' : 'Tidak'}\n` +
        `• Ukuran: ${st.fileLength ? (Number(st.fileLength) / 1024).toFixed(1) : '?'} KB\n` +
        `• Dimensi: ${st.width || 512}x${st.height || 512}\n` +
        `• Mimetype: ${st.mimetype || 'image/webp'}`
      );
    },
  },
  {
    name: 'togif',
    category: 'sticker',
    permission: 'media.use',
    cooldownMs: 4000,
    description: 'Ubah video/stiker animasi menjadi GIF WhatsApp',
    async execute({ msg, reply, whatsapp, mediaService }) {
      const direct = msg.raw?.message;
      const quoted = direct?.extendedTextMessage?.contextInfo?.quotedMessage;
      const target = direct?.videoMessage ? msg.raw : quoted?.videoMessage ? { key: msg.raw.key, message: quoted } : null;
      if (!target) return reply('Kirim atau balas video pendek dengan `.togif`.');
      const buf = await whatsapp.downloadMedia(target);
      const out = await mediaService.withTempFiles('mp4', 'mp4', buf, (inPath, outPath) => [
        '-t', '6', '-i', inPath, '-an', '-vf', 'scale=420:-2', '-c:v', 'libx264', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', outPath,
      ]);
      await whatsapp.sendMessage(msg.chatId, { video: out, gifPlayback: true }, { quoted: msg.raw });
    },
  },
  {
    name: 'tomp4',
    aliases: ['tovideo'],
    category: 'sticker',
    permission: 'media.use',
    cooldownMs: 4000,
    description: 'Konversi stiker/GIF menjadi video MP4',
    async execute({ msg, reply, whatsapp, mediaService }) {
      const quoted = msg.raw?.message?.extendedTextMessage?.contextInfo?.quotedMessage;
      if (!quoted?.stickerMessage) return reply('Balas sebuah stiker dengan `.tomp4`.');
      const buf = await whatsapp.downloadMedia({ key: msg.raw.key, message: quoted });
      const out = await mediaService.withTempFiles('webp', 'mp4', buf, (inPath, outPath) => [
        '-i', inPath, '-movflags', 'faststart', '-pix_fmt', 'yuv420p', '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', outPath,
      ]);
      await whatsapp.sendMessage(msg.chatId, { video: out, caption: 'Konversi ke MP4 selesai.' }, { quoted: msg.raw });
    },
  },
  {
    name: 'stickermark',
    aliases: ['swm'],
    category: 'sticker',
    permission: 'media.use',
    cooldownMs: 3000,
    description: 'Buat stiker dengan watermark pack & author (.stickermark pack|author)',
    async execute({ rawArgs, msg, reply, whatsapp, mediaService }) {
      const direct = msg.raw?.message;
      const quoted = direct?.extendedTextMessage?.contextInfo?.quotedMessage;
      const target = direct?.imageMessage ? msg.raw : quoted?.imageMessage ? { key: msg.raw.key, message: quoted } : null;
      if (!target) return reply('Kirim atau balas gambar dengan `.stickermark NamaPack|Author`.');
      const [pack = 'RYE Pack', author = msg.pushName || 'RYE'] = rawArgs.split('|');
      const buf = await whatsapp.downloadMedia(target);
      const sticker = await mediaService.imageToSticker(buf, { packName: pack.trim(), author: author.trim() });
      await whatsapp.sendMessage(msg.chatId, { sticker }, { quoted: msg.raw });
    },
  },
];
