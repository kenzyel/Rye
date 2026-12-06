function getVideoMessage(rawMsg) {
  const direct = rawMsg?.message;
  if (direct?.videoMessage) return rawMsg;
  const quoted = direct?.extendedTextMessage?.contextInfo?.quotedMessage;
  if (quoted?.videoMessage) return { key: rawMsg.key, message: quoted };
  return null;
}

const VIDEO_FILTERS = [
  { name: 'vflip', desc: 'Balik video secara vertikal', args: (i, o) => ['-i', i, '-vf', 'vflip', o] },
  { name: 'vmirror', desc: 'Balik video secara horizontal (mirror)', args: (i, o) => ['-i', i, '-vf', 'hflip', o] },
  { name: 'vbw', desc: 'Ubah video menjadi hitam-putih', args: (i, o) => ['-i', i, '-vf', 'hue=s=0', o] },
  { name: 'vmute', desc: 'Hapus suara dari video', args: (i, o) => ['-i', i, '-an', '-c:v', 'copy', o] },
  { name: 'vreverse', desc: 'Putar balik video dari akhir ke awal', args: (i, o) => ['-i', i, '-vf', 'reverse', '-af', 'areverse', o] },
  { name: 'vcompress', desc: 'Kompres ukuran video agar lebih ringan', args: (i, o) => ['-i', i, '-vcodec', 'libx264', '-crf', '28', o] },
];

export const plugins = [
  ...VIDEO_FILTERS.map((ef) => ({
    name: ef.name,
    category: 'video',
    permission: 'media.use',
    cooldownMs: 5000,
    description: ef.desc,
    async execute({ msg, reply, whatsapp, mediaService }) {
      const target = getVideoMessage(msg.raw);
      if (!target) {
        await reply(`Kirim atau balas video dengan perintah \`.${ef.name}\`.`);
        return;
      }
      const buf = await whatsapp.downloadMedia(target);
      const out = await mediaService.withTempFiles('mp4', 'mp4', buf, ef.args);
      await whatsapp.sendMessage(
        msg.chatId,
        { video: out, caption: `Selesai (${ef.name}).` },
        { quoted: msg.raw }
      );
    },
  })),
  {
    name: 'vframe',
    category: 'video',
    permission: 'media.use',
    cooldownMs: 4000,
    description: 'Ambil thumbnail gambar dari video',
    async execute({ msg, reply, whatsapp, mediaService }) {
      const target = getVideoMessage(msg.raw);
      if (!target) {
        await reply('Kirim atau balas video dengan perintah `.vframe`.');
        return;
      }
      const buf = await whatsapp.downloadMedia(target);
      const jpg = await mediaService.extractThumbnail(buf);
      await whatsapp.sendMessage(
        msg.chatId,
        { image: jpg, caption: 'Thumbnail video.' },
        { quoted: msg.raw }
      );
    },
  },
];
