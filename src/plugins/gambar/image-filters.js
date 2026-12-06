function getImageMessage(rawMsg) {
  const direct = rawMsg?.message;
  if (direct?.imageMessage) return rawMsg;
  const quoted = direct?.extendedTextMessage?.contextInfo?.quotedMessage;
  if (quoted?.imageMessage) return { key: rawMsg.key, message: quoted };
  return null;
}

const IMAGE_FILTERS = [
  { name: 'blur', desc: 'Tambahkan efek blur pada gambar', vf: 'boxblur=8:2' },
  { name: 'gray', aliases: ['bw', 'noir'], desc: 'Ubah gambar menjadi hitam-putih', vf: 'hue=s=0' },
  { name: 'sepia', aliases: ['vintage'], desc: 'Tambahkan efek warna sepia/vintage', vf: 'colorchannelmixer=.393:.769:.189:0:.349:.686:.168:0:.272:.534:.131' },
  { name: 'negate', aliases: ['invert'], desc: 'Balikkan warna gambar (negatif)', vf: 'negate' },
  { name: 'fliph', aliases: ['mirror'], desc: 'Balik gambar secara horizontal (cermin)', vf: 'hflip' },
  { name: 'flipv', desc: 'Balik gambar secara vertikal', vf: 'vflip' },
  { name: 'rotate', desc: 'Putar gambar 90 derajat searah jarum jam', vf: 'transpose=1' },
  { name: 'sharpen', desc: 'Pertajam detail gambar', vf: 'unsharp=5:5:1.2:5:5:0.0' },
  { name: 'pixelate', aliases: ['topixel'], desc: 'Tambahkan efek pixel art pada gambar', vf: 'scale=iw/10:ih/10:flags=neighbor,scale=iw*10:ih*10:flags=neighbor' },
  { name: 'vignette', desc: 'Tambahkan efek vignette gelap di tepi gambar', vf: 'vignette=PI/4' },
  { name: 'warm', desc: 'Berikan nuansa warna hangat pada gambar', vf: 'eq=saturation=1.25:gamma_r=1.12:gamma_b=0.92' },
  { name: 'cool', desc: 'Berikan nuansa warna dingin/biru pada gambar', vf: 'eq=saturation=1.1:gamma_r=0.92:gamma_b=1.15' },
];

export const plugins = [
  ...IMAGE_FILTERS.map((ef) => ({
    name: ef.name,
    aliases: ef.aliases || [],
    category: 'gambar',
    permission: 'media.use',
    cooldownMs: 3000,
    description: ef.desc,
    async execute({ msg, reply, whatsapp, mediaService }) {
      const target = getImageMessage(msg.raw);
      if (!target) {
        await reply(`Kirim atau balas gambar dengan perintah \`.${ef.name}\`.`);
        return;
      }
      const buf = await whatsapp.downloadMedia(target);
      const out = await mediaService.withTempFiles('png', 'png', buf, (inPath, outPath) => [
        '-i',
        inPath,
        '-vf',
        ef.vf,
        outPath,
      ]);
      await whatsapp.sendMessage(
        msg.chatId,
        { image: out, caption: `Efek *${ef.name}* selesai.` },
        { quoted: msg.raw }
      );
    },
  })),
  {
    name: 'tojpg',
    aliases: ['topng', 'towebp'],
    category: 'gambar',
    permission: 'media.use',
    cooldownMs: 3000,
    description: 'Konversi format gambar (tojpg / topng / towebp)',
    async execute({ command, msg, reply, whatsapp, mediaService }) {
      const target = getImageMessage(msg.raw);
      if (!target) {
        await reply(`Kirim atau balas gambar dengan \`.${command}\`.`);
        return;
      }
      const ext = command.replace(/^to/, '');
      const buf = await whatsapp.downloadMedia(target);
      const out = await mediaService.withTempFiles('png', ext, buf, (inPath, outPath) => [
        '-i',
        inPath,
        outPath,
      ]);
      await whatsapp.sendMessage(
        msg.chatId,
        {
          document: out,
          mimetype: `image/${ext === 'jpg' ? 'jpeg' : ext}`,
          fileName: `rye-converted.${ext}`,
        },
        { quoted: msg.raw }
      );
    },
  },
];
