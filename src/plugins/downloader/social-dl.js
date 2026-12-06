import { validatePublicHttpUrl } from '../../services/media/downloader-service.js';

async function fetchTikWm(url) {
  const res = await fetch(`https://www.tikwm.com/api/?url=${encodeURIComponent(url)}`, {
    headers: { 'User-Agent': 'RYE-WhatsApp-Bot/1.0' },
  });
  if (!res.ok) return null;
  const json = await res.json();
  return json?.code === 0 ? json.data : null;
}

export const plugins = [
  {
    name: 'tiktok',
    aliases: ['tt', 'ttdl', 'tiktokdl', 'ttdown'],
    category: 'downloader',
    permission: 'media.use',
    cooldownMs: 5000,
    description: 'Unduh video TikTok tanpa watermark (.tiktok <url>)',
    async execute({ args, msg, reply, whatsapp }) {
      const rawUrl = args[0];
      if (!rawUrl) return reply('Format: .tiktok <link video TikTok>');
      const parsed = validatePublicHttpUrl(rawUrl);
      if (!/tiktok\.com$/i.test(parsed.hostname)) {
        return reply('Masukkan tautan TikTok yang valid (tiktok.com / vm.tiktok.com / vt.tiktok.com).');
      }

      const data = await fetchTikWm(parsed.toString());
      if (!data?.play) {
        return reply('Gagal mengambil video TikTok. Pastikan video bersifat publik.');
      }

      const videoRes = await fetch(data.play);
      if (!videoRes.ok) return reply('Gagal mengunduh file video TikTok.');
      const buf = Buffer.from(await videoRes.arrayBuffer());
      if (buf.length > 50 * 1024 * 1024) return reply('Ukuran video melebihi batas 50 MB.');

      const caption = `*TikTok Downloader*\n${data.title || ''}\n👤 ${data.author?.nickname || '-'}`;
      if (whatsapp) {
        await whatsapp.sendMessage(msg.chatId, { video: buf, caption }, { quoted: msg.raw });
      } else {
        await reply(`TikTok berhasil diunduh (${buf.length} bytes).`);
      }
    },
  },
  {
    name: 'tiktokmp3',
    aliases: ['ttmp3', 'ttaudio', 'tiktokaudio'],
    category: 'downloader',
    permission: 'media.use',
    cooldownMs: 5000,
    description: 'Unduh audio MP3 dari video TikTok (.tiktokmp3 <url>)',
    async execute({ args, msg, reply, whatsapp }) {
      const rawUrl = args[0];
      if (!rawUrl) return reply('Format: .tiktokmp3 <link video TikTok>');
      const parsed = validatePublicHttpUrl(rawUrl);
      const data = await fetchTikWm(parsed.toString());
      const audioUrl = data?.music || data?.music_info?.play;
      if (!audioUrl) return reply('Gagal mengambil audio dari tautan TikTok tersebut.');

      const audioRes = await fetch(audioUrl);
      if (!audioRes.ok) return reply('Gagal mengunduh file audio TikTok.');
      const buf = Buffer.from(await audioRes.arrayBuffer());
      if (whatsapp) {
        await whatsapp.sendMessage(
          msg.chatId,
          { audio: buf, mimetype: 'audio/mpeg' },
          { quoted: msg.raw }
        );
      } else {
        await reply(`Audio TikTok berhasil diunduh (${buf.length} bytes).`);
      }
    },
  },
];
