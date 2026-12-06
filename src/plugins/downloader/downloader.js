export const plugins = [
  {
    name: 'dl',
    aliases: ['download', 'unduh'],
    category: 'downloader',
    permission: 'media.use',
    description: 'Unduh media dari URL yang didukung modul downloader',
    cooldownMs: 4000,
    async execute({ args, msg, reply, whatsapp, downloaderService }) {
      const url = args[0];
      if (!url) {
        await reply('Format: .dl <url>');
        return;
      }

      const result = await downloaderService.download(url);
      if (!whatsapp) {
        await reply(`Berhasil diunduh (${result.mediaType}, ${result.buffer.length} bytes).`);
        return;
      }

      const payloadMap = {
        video: { video: result.buffer, caption: result.title },
        audio: { audio: result.buffer, mimetype: 'audio/mpeg' },
        image: { image: result.buffer, caption: result.title },
        document: {
          document: result.buffer,
          mimetype: result.contentType,
          fileName: result.title,
        },
      };

      await whatsapp.sendMessage(
        msg.chatId,
        payloadMap[result.mediaType] || payloadMap.document,
        { quoted: msg.raw }
      );
    },
  },
  {
    name: 'dlinfo',
    category: 'downloader',
    permission: 'media.use',
    description: 'Lihat daftar modul provider downloader yang aktif',
    async execute({ reply, downloaderService }) {
      const providers = downloaderService.listProviders();
      await reply(`*Provider Downloader Aktif:*\n- ${providers.join('\n- ')}`);
    },
  },
];
