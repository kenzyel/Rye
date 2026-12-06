import { attachStickerExif } from '../../services/media/media-service.js';

export const plugins = [
  {
    name: 'wm',
    aliases: ['swm', 'take', 'stickerwm'],
    category: 'sticker',
    permission: 'media.use',
    description: 'Ubah watermark pack & author stiker (.wm Pack|Author)',
    cooldownMs: 2000,
    async execute({ rawArgs, msg, reply, whatsapp }) {
      const quoted = msg.raw?.message?.extendedTextMessage?.contextInfo?.quotedMessage;
      if (!quoted?.stickerMessage) {
        await reply('Balas stiker dengan `.wm NamaPack | NamaAuthor`.');
        return;
      }
      const [packName, author] = rawArgs
        ? rawArgs.split('|').map((s) => s.trim())
        : ['RYE Pack', 'RYE Bot'];

      const buf = await whatsapp.downloadMedia({ key: msg.raw.key, message: quoted });
      const updated = await attachStickerExif(buf, {
        packName: packName || 'RYE Pack',
        author: author || 'RYE Bot',
      });
      await whatsapp.sendMessage(msg.chatId, { sticker: updated }, { quoted: msg.raw });
    },
  },
];
