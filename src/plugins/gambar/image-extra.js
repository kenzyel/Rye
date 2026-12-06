import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

function getImageMessage(rawMsg) {
  const direct = rawMsg?.message;
  if (direct?.imageMessage) return rawMsg;
  const quoted = direct?.extendedTextMessage?.contextInfo?.quotedMessage;
  if (quoted?.imageMessage) return { key: rawMsg.key, message: quoted };
  return null;
}

function escapeFilterPath(filePath) {
  return filePath.replace(/\\/g, '/').replace(/:/g, '\\:');
}

export const plugins = [
  {
    name: 'crop',
    aliases: ['autocrop', 'square'],
    category: 'gambar',
    permission: 'media.use',
    cooldownMs: 3000,
    description: 'Potong gambar menjadi persegi 1:1 di tengah (cocok untuk foto profil)',
    async execute({ msg, reply, whatsapp, mediaService }) {
      const target = getImageMessage(msg.raw);
      if (!target || !whatsapp) return reply('Kirim atau balas gambar dengan `.crop`.');
      const buf = await whatsapp.downloadMedia(target);
      const out = await mediaService.withTempFiles('png', 'png', buf, (i, o) => [
        '-i',
        i,
        '-vf',
        "crop='min(iw,ih)':'min(iw,ih)'",
        o,
      ]);
      await whatsapp.sendMessage(
        msg.chatId,
        { image: out, caption: 'Gambar berhasil di-crop 1:1.' },
        { quoted: msg.raw }
      );
    },
  },
  {
    name: 'resize',
    aliases: ['ubahukuran'],
    category: 'gambar',
    permission: 'media.use',
    cooldownMs: 3000,
    description: 'Ubah dimensi gambar (.resize 800x600)',
    async execute({ args, msg, reply, whatsapp, mediaService }) {
      const target = getImageMessage(msg.raw);
      const dim = String(args[0] || '').match(/^(\d{2,4})x(\d{2,4})$/i);
      if (!target || !dim || !whatsapp) {
        return reply('Kirim/balas gambar dengan `.resize <lebar>x<tinggi>` (contoh: `.resize 800x600`).');
      }
      const w = Math.min(2048, Math.max(32, Number(dim[1])));
      const h = Math.min(2048, Math.max(32, Number(dim[2])));
      const buf = await whatsapp.downloadMedia(target);
      const out = await mediaService.withTempFiles('png', 'png', buf, (i, o) => [
        '-i',
        i,
        '-vf',
        `scale=${w}:${h}`,
        o,
      ]);
      await whatsapp.sendMessage(
        msg.chatId,
        { image: out, caption: `Ukuran diubah ke ${w}×${h}px.` },
        { quoted: msg.raw }
      );
    },
  },
  {
    name: 'watermark',
    aliases: ['wmimg'],
    category: 'gambar',
    permission: 'media.use',
    cooldownMs: 3000,
    description: 'Tambahkan teks watermark di sudut kanan bawah gambar (.watermark <teks>)',
    async execute({ rawArgs, msg, reply, whatsapp, mediaService }) {
      const target = getImageMessage(msg.raw);
      if (!target || !rawArgs || !whatsapp) {
        return reply('Kirim/balas gambar dengan `.watermark <teks watermark>`.');
      }
      const buf = await whatsapp.downloadMedia(target);
      const id = crypto.randomBytes(6).toString('hex');
      const txtPath = path.join(mediaService.tempDir, `wm-${id}.txt`);
      try {
        fs.writeFileSync(txtPath, rawArgs.slice(0, 60), 'utf8');
        const out = await mediaService.withTempFiles('png', 'png', buf, (i, o) => [
          '-i',
          i,
          '-vf',
          `drawtext=textfile='${escapeFilterPath(txtPath)}':fontcolor=white@0.75:borderw=2:bordercolor=black@0.75:fontsize=28:x=w-text_w-20:y=h-text_h-20`,
          o,
        ]);
        await whatsapp.sendMessage(
          msg.chatId,
          { image: out, caption: 'Watermark berhasil ditambahkan.' },
          { quoted: msg.raw }
        );
      } finally {
        if (fs.existsSync(txtPath)) fs.rmSync(txtPath, { force: true });
      }
    },
  },
];
