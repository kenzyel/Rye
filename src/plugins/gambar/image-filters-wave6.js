function getImageMessage(rawMsg) {
  const direct = rawMsg?.message;
  if (direct?.imageMessage) return rawMsg;
  const quoted = direct?.extendedTextMessage?.contextInfo?.quotedMessage;
  if (quoted?.imageMessage) return { key: rawMsg.key, message: quoted };
  return null;
}

const WAVE6_IMAGE_FILTERS = [
  { name: 'brightness', desc: 'Terangkan kecerahan gambar', vf: 'eq=brightness=0.18' },
  { name: 'contrast', desc: 'Tingkatkan kontras gambar', vf: 'eq=contrast=1.45' },
  { name: 'saturate', desc: 'Tingkatkan saturasi warna gambar', vf: 'eq=saturation=1.7' },
  { name: 'emboss', desc: 'Efek timbul (emboss) pada gambar', vf: 'convolution=-2 -1 0 -1 1 1 0 1 2:-2 -1 0 -1 1 1 0 1 2:-2 -1 0 -1 1 1 0 1 2:-2 -1 0 -1 1 1 0 1 2' },
  { name: 'edge', desc: 'Deteksi garis tepi (edge detect)', vf: 'edgedetect=low=0.1:high=0.4' },
  { name: 'glitch', desc: 'Efek RGB chromatic glitch pada gambar', vf: 'rgbashift=rh=-8:bv=8:gh=4' },
  { name: 'grain', desc: 'Tambahkan efek film grain klasik', vf: 'noise=alls=22:allf=t+u' },
  { name: 'vhs', aliases: ['retrovhs'], desc: 'Efek kamera VHS retro', vf: 'eq=saturation=0.85:contrast=1.2,rgbashift=rh=-4:bh=4,noise=alls=18:allf=t' },
  { name: 'cinematic', aliases: ['darkcinematic'], desc: 'Nuansa warna sinematik teal & orange', vf: 'eq=contrast=1.18:saturation=1.15,colorbalance=rs=0.08:gs=-0.02:bs=-0.1:rh=0.08:bh=-0.08' },
  { name: 'duotone', desc: 'Efek duotone ungu-biru neon', vf: 'hue=s=0,colorbalance=rs=0.25:gs=-0.15:bs=0.35' },
  { name: 'dramatic', desc: 'Efek dramatis kontras tinggi & gelap', vf: 'eq=contrast=1.4:brightness=-0.08:saturation=0.75,vignette=PI/3' },
  { name: 'fade', desc: 'Efek pudar (faded film look)', vf: 'curves=all=0/0.12 0.5/0.52 1/0.9' },
  { name: 'lomo', desc: 'Efek kamera Lomo warna pekat + vignette', vf: 'eq=contrast=1.25:saturation=1.4,vignette=PI/3.5' },
  { name: 'pastel', desc: 'Ubah nuansa gambar jadi lembut/pastel', vf: 'eq=saturation=0.65:brightness=0.1:contrast=0.9' },
  { name: 'vivid', desc: 'Efek warna cerah & tajam (vivid)', vf: 'eq=saturation=1.55:contrast=1.15,unsharp=5:5:0.8:5:5:0' },
  { name: 'xray', desc: 'Efek sinar-X (X-Ray)', vf: 'hue=s=0,negate,eq=contrast=1.3' },
  { name: 'termal', desc: 'Efek kamera termal (heatmap)', vf: 'hue=s=0,pseudocolor=preset=heat' },
  { name: 'sketsa', desc: 'Ubah gambar jadi sketsa pensil', vf: 'hue=s=0,edgedetect=mode=colormix:high=0,negate' },
  { name: 'oilpaint', aliases: ['tooil'], desc: 'Efek lukisan cat minyak', vf: 'median=radius=5,eq=saturation=1.3' },
  { name: 'posterize', desc: 'Efek poster warna terbatas', vf: 'eq=contrast=1.35:saturation=1.4,format=rgb24,elbg=l=16' },
  { name: 'denoise', desc: 'Haluskan noise pada foto', vf: 'hqdn3d=4:3:6:4.5' },
  { name: 'roundimg', aliases: ['fotobulat'], desc: 'Potong gambar jadi persegi rasio 1:1', vf: 'crop=min(iw\\,ih):min(iw\\,ih),scale=512:512' },
  { name: 'border', aliases: ['bingkai'], desc: 'Tambahkan bingkai putih rapi di sekeliling foto', vf: 'pad=iw+40:ih+40:20:20:white' },
  { name: 'polaroid', desc: 'Bingkai bergaya foto Polaroid klasik', vf: 'pad=iw+48:ih+130:24:24:white' },
  { name: 'storyfit', desc: 'Sesuaikan foto ke rasio Story 9:16 (720x1280)', vf: 'scale=720:1280:force_original_aspect_ratio=decrease,pad=720:1280:(ow-iw)/2:(oh-ih)/2:black' },
];

export const plugins = WAVE6_IMAGE_FILTERS.map((ef) => ({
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
}));
