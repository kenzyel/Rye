function getTargetMediaMessage(rawMsg, expectedTypes) {
  const direct = rawMsg?.message;
  for (const type of expectedTypes) {
    if (direct?.[type]) return { mediaMsg: rawMsg, type };
  }
  const quoted = direct?.extendedTextMessage?.contextInfo?.quotedMessage;
  if (quoted) {
    for (const type of expectedTypes) {
      if (quoted[type]) {
        return { mediaMsg: { key: rawMsg.key, message: quoted }, type };
      }
    }
  }
  return null;
}

export const plugins = [
  {
    name: 'sticker',
    aliases: ['s', 'stiker'],
    category: 'sticker',
    permission: 'media.use',
    description: 'Ubah gambar atau video pendek menjadi stiker WhatsApp',
    cooldownMs: 3000,
    async execute({ rawArgs, msg, reply, whatsapp, mediaService }) {
      const target = getTargetMediaMessage(msg.raw, ['imageMessage', 'videoMessage']);
      if (!target) {
        await reply('Kirim atau balas gambar/video pendek dengan caption `.sticker [pack|author]`.');
        return;
      }

      const buffer = await whatsapp.downloadMedia(target.mediaMsg);
      const [packName, author] = rawArgs
        ? rawArgs.split('|').map((s) => s.trim())
        : ['RYE Sticker', 'RYE Bot'];

      const stickerBuf =
        target.type === 'videoMessage'
          ? await mediaService.videoToSticker(buffer, { packName, author })
          : await mediaService.imageToSticker(buffer, { packName, author });

      await whatsapp.sendMessage(msg.chatId, { sticker: stickerBuf }, { quoted: msg.raw });
    },
  },
  {
    name: 'toimage',
    aliases: ['toimg'],
    category: 'sticker',
    permission: 'media.use',
    description: 'Ubah stiker WhatsApp menjadi gambar PNG',
    cooldownMs: 3000,
    async execute({ msg, reply, whatsapp, mediaService }) {
      const target = getTargetMediaMessage(msg.raw, ['stickerMessage']);
      if (!target) {
        await reply('Balas stiker dengan perintah `.toimage`.');
        return;
      }
      const buffer = await whatsapp.downloadMedia(target.mediaMsg);
      const pngBuffer = await mediaService.stickerToImage(buffer);
      await whatsapp.sendMessage(
        msg.chatId,
        { image: pngBuffer, caption: 'Stiker berhasil dikonversi ke gambar.' },
        { quoted: msg.raw }
      );
    },
  },
  {
    name: 'tovn',
    aliases: ['toptt'],
    category: 'audio',
    permission: 'media.use',
    description: 'Ubah audio menjadi voice note (PTT) WhatsApp',
    cooldownMs: 3000,
    async execute({ msg, reply, whatsapp, mediaService }) {
      const target = getTargetMediaMessage(msg.raw, ['audioMessage', 'videoMessage']);
      if (!target) {
        await reply('Balas pesan audio/video dengan perintah `.tovn`.');
        return;
      }
      const buffer = await whatsapp.downloadMedia(target.mediaMsg);
      const oggBuffer = await mediaService.audioToVoiceNote(buffer);
      await whatsapp.sendMessage(
        msg.chatId,
        { audio: oggBuffer, mimetype: 'audio/ogg; codecs=opus', ptt: true },
        { quoted: msg.raw }
      );
    },
  },
  {
    name: 'compress',
    category: 'media',
    permission: 'media.use',
    description: 'Kompres ukuran gambar agar lebih ringan',
    cooldownMs: 3000,
    async execute({ msg, reply, whatsapp, mediaService }) {
      const target = getTargetMediaMessage(msg.raw, ['imageMessage']);
      if (!target) {
        await reply('Kirim atau balas gambar dengan perintah `.compress`.');
        return;
      }
      const buffer = await whatsapp.downloadMedia(target.mediaMsg);
      const jpgBuffer = await mediaService.compressImage(buffer);
      await whatsapp.sendMessage(
        msg.chatId,
        { image: jpgBuffer, caption: 'Gambar berhasil dikompres.' },
        { quoted: msg.raw }
      );
    },
  },
];
