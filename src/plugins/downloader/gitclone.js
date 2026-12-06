export const plugins = [
  {
    name: 'gitclone',
    aliases: ['ghclone', 'githubdl', 'repodownload'],
    category: 'downloader',
    permission: 'media.use',
    cooldownMs: 5000,
    description: 'Unduh repository GitHub publik sebagai file ZIP (.gitclone <url_repo>)',
    async execute({ args, msg, reply, whatsapp }) {
      const rawUrl = args[0];
      const match = String(rawUrl || '').match(/github\.com\/([^/\s]+)\/([^/\s#?]+)/i);
      if (!match) {
        await reply('Format: .gitclone https://github.com/<user>/<repo>');
        return;
      }
      const user = match[1];
      const repo = match[2].replace(/\.git$/i, '');
      const zipUrl = `https://api.github.com/repos/${user}/${repo}/zipball`;

      const res = await fetch(zipUrl, { headers: { 'User-Agent': 'RYE-WhatsApp-Bot/1.0' } });
      if (!res.ok) {
        await reply(`Gagal mengunduh repo ${user}/${repo} (pastikan repo bersifat publik).`);
        return;
      }
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length > 50 * 1024 * 1024) {
        await reply('Ukuran repository melebihi batas 50 MB.');
        return;
      }
      if (whatsapp) {
        await whatsapp.sendMessage(
          msg.chatId,
          { document: buf, mimetype: 'application/zip', fileName: `${repo}.zip` },
          { quoted: msg.raw }
        );
      } else {
        await reply(`Repo ${user}/${repo}.zip berhasil diunduh (${buf.length} bytes).`);
      }
    },
  },
];
