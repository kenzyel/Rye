import { validatePublicHttpUrl } from '../../services/media/downloader-service.js';

const MAX_BYTES = 50 * 1024 * 1024;
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

async function fetchTikWm(url) {
  const res = await fetch(`https://www.tikwm.com/api/?url=${encodeURIComponent(url)}`, {
    headers: { 'User-Agent': UA },
  });
  if (!res.ok) return null;
  const json = await res.json();
  return json?.code === 0 ? json.data : null;
}

async function fetchBuffer(url) {
  const res = await fetch(url, { headers: { 'User-Agent': UA }, redirect: 'follow' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const ct = res.headers.get('content-type') || '';
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length > MAX_BYTES) throw new Error('Ukuran file melebihi batas 50 MB.');
  return { buf, contentType: ct, finalUrl: res.url };
}

async function extractOgMedia(url) {
  const res = await fetch(url, { headers: { 'User-Agent': UA }, redirect: 'follow' });
  if (!res.ok) return null;
  const html = await res.text();
  const vid = html.match(/property=["']og:video(?::url)?["'][^>]*content=["']([^"']+)["']/i)?.[1];
  const aud = html.match(/property=["']og:audio["'][^>]*content=["']([^"']+)["']/i)?.[1];
  const img = html.match(/property=["']og:image["'][^>]*content=["']([^"']+)["']/i)?.[1];
  const title = html.match(/property=["']og:title["'][^>]*content=["']([^"']+)["']/i)?.[1] || '';
  return { video: vid, audio: aud, image: img, title };
}

async function handleGenericMediaDownload({ rawUrl, platformLabel, preferAudio = false, msg, reply, whatsapp }) {
  if (!rawUrl) return reply(`Format: masukkan tautan *${platformLabel}* yang valid.`);
  const parsed = validatePublicHttpUrl(rawUrl);

  // TikTok direct path via TikWM
  if (/tiktok\.com$/i.test(parsed.hostname)) {
    const data = await fetchTikWm(parsed.toString());
    const mediaUrl = preferAudio ? data?.music || data?.music_info?.play : data?.play;
    if (mediaUrl) {
      const { buf } = await fetchBuffer(mediaUrl);
      if (preferAudio) {
        return whatsapp.sendMessage(msg.chatId, { audio: buf, mimetype: 'audio/mpeg' }, { quoted: msg.raw });
      }
      return whatsapp.sendMessage(msg.chatId, { video: buf, caption: `*${platformLabel}*\n${data.title || ''}` }, { quoted: msg.raw });
    }
  }

  // Try direct media or OG-media extraction
  try {
    const head = await fetch(parsed.toString(), { method: 'HEAD', headers: { 'User-Agent': UA }, redirect: 'follow' });
    const ct = head.headers.get('content-type') || '';
    if (ct.startsWith('video/') || ct.startsWith('audio/') || ct.startsWith('image/')) {
      const { buf } = await fetchBuffer(parsed.toString());
      if (ct.startsWith('video/')) return whatsapp.sendMessage(msg.chatId, { video: buf, caption: `*${platformLabel}*` }, { quoted: msg.raw });
      if (ct.startsWith('audio/')) return whatsapp.sendMessage(msg.chatId, { audio: buf, mimetype: ct }, { quoted: msg.raw });
      return whatsapp.sendMessage(msg.chatId, { image: buf, caption: `*${platformLabel}*` }, { quoted: msg.raw });
    }
    const og = await extractOgMedia(parsed.toString());
    const targetUrl = preferAudio ? og?.audio || og?.video : og?.video || og?.image;
    if (targetUrl && /^https?:\/\//i.test(targetUrl)) {
      const { buf, contentType } = await fetchBuffer(targetUrl);
      if (contentType.startsWith('video/')) {
        return whatsapp.sendMessage(msg.chatId, { video: buf, caption: `*${platformLabel}*\n${og.title}` }, { quoted: msg.raw });
      }
      if (contentType.startsWith('audio/')) {
        return whatsapp.sendMessage(msg.chatId, { audio: buf, mimetype: contentType }, { quoted: msg.raw });
      }
      if (contentType.startsWith('image/')) {
        return whatsapp.sendMessage(msg.chatId, { image: buf, caption: `*${platformLabel}*\n${og.title}` }, { quoted: msg.raw });
      }
    }
  } catch {
    // Fall through to helpful response
  }

  await reply(
    `⚠️ Media *${platformLabel}* tidak dapat diambil langsung (kemungkinan privat atau butuh autentikasi platform).\nPastikan tautan publik atau coba tautan media langsung.`
  );
}

const PLATFORM_DOWNLOADERS = [
  { name: 'aio', aliases: ['aio2', 'aiodl', 'allindl', 'allinone', 'allinone2', 'omnify', 'dla', 'unduhaudio'], label: 'All-in-One Downloader' },
  { name: 'ig', aliases: ['ig2', 'igdl', 'instagram', 'instagramdl', 'reels'], label: 'Instagram' },
  { name: 'igmp3', aliases: ['igaudio'], label: 'Instagram Audio', preferAudio: true },
  { name: 'fb', aliases: ['fbdl', 'fbdown', 'facebook', 'facebookdl'], label: 'Facebook' },
  { name: 'twitter', aliases: ['tw', 'twdl', 'x', 'xdl'], label: 'Twitter / X' },
  { name: 'yt', aliases: ['ytmp4', 'youtubemp4', 'ytv', 'ytvideo'], label: 'YouTube Video' },
  { name: 'ytmp3', aliases: ['yta', 'ytaudio', 'youtubemp3'], label: 'YouTube Audio', preferAudio: true },
  { name: 'pinterest', aliases: ['pin', 'pindl', 'pindl2', 'pindownload', 'pindownload2', 'pintdl', 'pinterestdl', 'pinterestdl2'], label: 'Pinterest' },
  { name: 'spotify', aliases: ['spdl', 'spotdl', 'spotidl', 'spotify-dl', 'spotifydl'], label: 'Spotify' },
  { name: 'soundcloud', aliases: ['scdl', 'sound'], label: 'SoundCloud', preferAudio: true },
  { name: 'reddit', aliases: ['rdl'], label: 'Reddit' },
  { name: 'threads', aliases: ['threaddl', 'threadsdl'], label: 'Threads' },
  { name: 'bilibili', aliases: ['bili', 'blibli'], label: 'Bilibili' },
  { name: 'capcut', aliases: ['capcutdl', 'cc', 'ccdl'], label: 'CapCut' },
  { name: 'douyin', aliases: ['douyindl', 'dydl'], label: 'Douyin' },
  { name: 'xiaohongshu', aliases: ['xhs', 'xhsdl', 'rednote', 'rednotedl'], label: 'Xiaohongshu / RedNote' },
  { name: 'snackvideo', aliases: ['snackvideodl', 'sv', 'svdl'], label: 'SnackVideo' },
  { name: 'likee', aliases: ['likeedl', 'lk', 'lkdl'], label: 'Likee' },
  { name: 'dailymotion', aliases: ['dailymotiondl', 'dmdl'], label: 'Dailymotion' },
  { name: 'cocofun', aliases: ['cocofundl', 'cfdl'], label: 'CocoFun' },
  { name: 'shopeevid', aliases: ['shopeedl', 'shopeevideo'], label: 'Shopee Video' },
  { name: 'videy', aliases: ['videydl', 'videydownload', 'vdl'], label: 'Videy' },
  { name: 'terabox', aliases: ['tera', 'teraboxdl', 'teradl', 'tb', 'tbdl', 'tdl'], label: 'Terabox' },
  { name: 'sfile', aliases: ['sfiledl', 'sfiledownload'], label: 'Sfile.mobi' },
  { name: 'kraken', aliases: ['kfdl'], label: 'KrakenFiles' },
  { name: 'alightmotion', aliases: ['alightmotiondl', 'amdl'], label: 'Alight Motion' },
  { name: 'slideshare', aliases: ['ssdl', 'ssimg'], label: 'SlideShare' },
];

export const plugins = [
  ...PLATFORM_DOWNLOADERS.map((p) => ({
    name: p.name,
    aliases: p.aliases || [],
    category: 'downloader',
    permission: 'media.use',
    cooldownMs: 4000,
    description: `Unduh media dari ${p.label} (.${p.name} <url>)`,
    async execute({ args, msg, reply, whatsapp }) {
      await handleGenericMediaDownload({
        rawUrl: args[0],
        platformLabel: p.label,
        preferAudio: Boolean(p.preferAudio),
        msg,
        reply,
        whatsapp,
      });
    },
  })),
  {
    name: 'tiktok2',
    aliases: ['tiktok3', 'tiktok4', 'tt2', 'tt3', 'tt4', 'ttdl2', 'ttdl4', 'ttdown2', 'tiktokdl2', 'tiktokboost', 'ttboost', 'boosttiktok', 'tiktoksc', 'tthtml'],
    category: 'downloader',
    permission: 'media.use',
    cooldownMs: 5000,
    description: 'Unduh video TikTok alternatif tanpa watermark (.tiktok2 <url>)',
    async execute({ args, msg, reply, whatsapp }) {
      await handleGenericMediaDownload({ rawUrl: args[0], platformLabel: 'TikTok HD', msg, reply, whatsapp });
    },
  },
  {
    name: 'tiktokmusic',
    aliases: ['ttmusic', 'tta'],
    category: 'downloader',
    permission: 'media.use',
    cooldownMs: 5000,
    description: 'Unduh musik MP3 dari TikTok (.tiktokmusic <url>)',
    async execute({ args, msg, reply, whatsapp }) {
      await handleGenericMediaDownload({ rawUrl: args[0], platformLabel: 'TikTok Music', preferAudio: true, msg, reply, whatsapp });
    },
  },
  {
    name: 'tiktokslide',
    aliases: ['ttslide', 'tiktokimg', 'ttimg', 'carousel'],
    category: 'downloader',
    permission: 'media.use',
    cooldownMs: 5000,
    description: 'Unduh foto slide/carousel TikTok (.tiktokslide <url>)',
    async execute({ args, msg, reply, whatsapp }) {
      if (!args[0]) return reply('Format: `.tiktokslide <link TikTok slide>`');
      const parsed = validatePublicHttpUrl(args[0]);
      const data = await fetchTikWm(parsed.toString());
      const images = data?.images;
      if (!Array.isArray(images) || images.length === 0) {
        return reply('Tautan ini bukan TikTok slide foto (coba `.tiktok <url>` untuk video).');
      }
      for (const imgUrl of images.slice(0, 6)) {
        const { buf } = await fetchBuffer(imgUrl);
        await whatsapp.sendMessage(msg.chatId, { image: buf }, { quoted: msg.raw });
      }
    },
  },
  {
    name: 'tiktokdoc',
    category: 'downloader',
    permission: 'media.use',
    cooldownMs: 5000,
    description: 'Unduh video TikTok sebagai dokumen MP4 tanpa kompresi (.tiktokdoc <url>)',
    async execute({ args, msg, reply, whatsapp }) {
      if (!args[0]) return reply('Format: `.tiktokdoc <link TikTok>`');
      const parsed = validatePublicHttpUrl(args[0]);
      const data = await fetchTikWm(parsed.toString());
      if (!data?.play) return reply('Gagal mengambil video TikTok.');
      const { buf } = await fetchBuffer(data.play);
      await whatsapp.sendMessage(
        msg.chatId,
        { document: buf, mimetype: 'video/mp4', fileName: `tiktok-${Date.now()}.mp4` },
        { quoted: msg.raw }
      );
    },
  },
  {
    name: 'tiktoksearch',
    aliases: ['ttsearch', 'searchtt'],
    category: 'downloader',
    permission: 'media.use',
    cooldownMs: 5000,
    description: 'Cari video TikTok berdasarkan kata kunci (.tiktoksearch <query>)',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) return reply('Format: `.tiktoksearch <kata kunci>`');
      const res = await fetch(`https://www.tikwm.com/api/feed/search?keywords=${encodeURIComponent(rawArgs)}&count=5`, {
        headers: { 'User-Agent': UA },
      });
      const json = await res.json().catch(() => ({}));
      const videos = json?.data?.videos || [];
      if (!videos.length) return reply('Tidak ditemukan hasil TikTok untuk kata kunci tersebut.');
      const lines = videos.map((v, i) => `${i + 1}. *${(v.title || 'Tanpa judul').slice(0, 60)}*\n   👤 ${v.author?.nickname || '-'} | https://www.tiktok.com/@${v.author?.unique_id || 'user'}/video/${v.video_id}`);
      await reply(`🎵 *Hasil Pencarian TikTok: ${rawArgs}*\n\n${lines.join('\n\n')}`);
    },
  },
  {
    name: 'gdrive',
    aliases: ['gdrivedl', 'googledrive'],
    category: 'downloader',
    permission: 'media.use',
    cooldownMs: 5000,
    description: 'Ambil link unduhan langsung dari Google Drive (.gdrive <url>)',
    async execute({ args, reply }) {
      if (!args[0]) return reply('Format: `.gdrive <link Google Drive>`');
      const parsed = validatePublicHttpUrl(args[0]);
      const id = parsed.pathname.match(/\/d\/([a-zA-Z0-9_-]+)/)?.[1] || parsed.searchParams.get('id');
      if (!id) return reply('ID file Google Drive tidak ditemukan pada tautan tersebut.');
      await reply(`📁 *Google Drive Direct Link*\nID: \`${id}\`\nUnduh langsung: https://drive.google.com/uc?export=download&id=${id}`);
    },
  },
  {
    name: 'pixeldrain',
    aliases: ['pixeldraindl', 'pddl', 'pddownload'],
    category: 'downloader',
    permission: 'media.use',
    cooldownMs: 5000,
    description: 'Unduh file publik dari Pixeldrain (.pixeldrain <url>)',
    async execute({ args, msg, reply, whatsapp }) {
      if (!args[0]) return reply('Format: `.pixeldrain <link pixeldrain>`');
      const parsed = validatePublicHttpUrl(args[0]);
      const id = parsed.pathname.match(/\/u\/([a-zA-Z0-9]+)/)?.[1];
      if (!id) return reply('Format link Pixeldrain tidak valid (contoh: https://pixeldrain.com/u/xxxx).');
      const infoRes = await fetch(`https://pixeldrain.com/api/file/${id}/info`);
      const info = infoRes.ok ? await infoRes.json() : { name: `pixeldrain-${id}` };
      const { buf, contentType } = await fetchBuffer(`https://pixeldrain.com/api/file/${id}`);
      await whatsapp.sendMessage(
        msg.chatId,
        { document: buf, mimetype: contentType || 'application/octet-stream', fileName: info.name || `file-${id}` },
        { quoted: msg.raw }
      );
    },
  },
  {
    name: 'mediafire',
    aliases: ['mediafiredl', 'mf', 'mfdl'],
    category: 'downloader',
    permission: 'media.use',
    cooldownMs: 5000,
    description: 'Ekstrak tautan unduhan langsung dari MediaFire (.mediafire <url>)',
    async execute({ args, reply }) {
      if (!args[0]) return reply('Format: `.mediafire <link mediafire>`');
      const parsed = validatePublicHttpUrl(args[0]);
      const res = await fetch(parsed.toString(), { headers: { 'User-Agent': UA } });
      const html = await res.text();
      const dl = html.match(/href="(https:\/\/download\d+\.mediafire\.com\/[^"]+)"/i)?.[1];
      if (!dl) return reply('Gagal mengekstrak link langsung MediaFire.');
      await reply(`📦 *MediaFire Direct Link*\n${dl}`);
    },
  },
  {
    name: 'gitdl',
    category: 'downloader',
    permission: 'media.use',
    cooldownMs: 5000,
    description: 'Unduh arsip ZIP repositori GitHub (.gitdl <user/repo atau url>)',
    async execute({ args, msg, reply, whatsapp }) {
      if (!args[0]) return reply('Format: `.gitdl owner/repo` atau `.gitdl https://github.com/owner/repo`');
      const clean = args[0].replace(/^https?:\/\/github\.com\//i, '').replace(/\.git$/i, '').replace(/\/$/, '');
      const [owner, repo] = clean.split('/');
      if (!owner || !repo) return reply('Format repositori tidak valid.');
      const zipUrl = `https://api.github.com/repos/${owner}/${repo}/zipball`;
      const { buf } = await fetchBuffer(zipUrl);
      await whatsapp.sendMessage(
        msg.chatId,
        { document: buf, mimetype: 'application/zip', fileName: `${repo}.zip` },
        { quoted: msg.raw }
      );
    },
  },
  {
    name: 'myinstants',
    aliases: ['instants'],
    category: 'downloader',
    permission: 'media.use',
    cooldownMs: 4000,
    description: 'Cari & kirim sound effect meme dari MyInstants (.myinstants <kata>)',
    async execute({ rawArgs, msg, reply, whatsapp }) {
      if (!rawArgs) return reply('Format: `.myinstants vine boom`');
      const res = await fetch(`https://www.myinstants.com/en/search/?name=${encodeURIComponent(rawArgs)}`, {
        headers: { 'User-Agent': UA },
      });
      const html = await res.text();
      const mp3Path = html.match(/play\('(\/media\/sounds\/[^']+\.mp3)'/i)?.[1];
      if (!mp3Path) return reply(`Sound effect *${rawArgs}* tidak ditemukan di MyInstants.`);
      const { buf } = await fetchBuffer(`https://www.myinstants.com${mp3Path}`);
      await whatsapp.sendMessage(msg.chatId, { audio: buf, mimetype: 'audio/mpeg' }, { quoted: msg.raw });
    },
  },
  {
    name: 'bypass',
    aliases: ['bypasslink', 'bypasslink2', 'unlocklink'],
    category: 'downloader',
    cooldownMs: 3000,
    description: 'Lacak tujuan akhir tautan pendek / redirect (.bypass <url>)',
    async execute({ args, reply }) {
      if (!args[0]) return reply('Format: `.bypass <short_url>`');
      const parsed = validatePublicHttpUrl(args[0]);
      const res = await fetch(parsed.toString(), { method: 'GET', headers: { 'User-Agent': UA }, redirect: 'follow' });
      await reply(`🔓 *Link Destination*\n• Awal: ${parsed.toString()}\n• Akhir: ${res.url}\n• Status: ${res.status}`);
    },
  },
  {
    name: 'ytsearch',
    aliases: ['yts', 'youtubesearch', 'ytinfo', 'ytpost', 'ytcommunity', 'ytupdate'],
    category: 'downloader',
    cooldownMs: 4000,
    description: 'Cari video YouTube berdasarkan kata kunci (.ytsearch <query>)',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) return reply('Format: `.ytsearch <judul lagu atau video>`');
      const res = await fetch(`https://www.youtube.com/results?search_query=${encodeURIComponent(rawArgs)}`, {
        headers: { 'User-Agent': UA },
      });
      const html = await res.text();
      const ids = [...new Set([...html.matchAll(/"videoId":"([a-zA-Z0-9_-]{11})"/g)].map((m) => m[1]))].slice(0, 5);
      if (!ids.length) return reply('Tidak ditemukan video YouTube.');
      await reply(`🎬 *Hasil YouTube: ${rawArgs}*\n${ids.map((id, i) => `${i + 1}. https://youtu.be/${id}`).join('\n')}`);
    },
  },
  {
    name: 'play',
    aliases: ['play2', 'play3', 'playaudio', 'player', 'putar', 'ytp', 'ytplay', 'carimusik'],
    category: 'downloader',
    cooldownMs: 4000,
    description: 'Cari musik / lagu cepat di YouTube (.play <judul lagu>)',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) return reply('Format: `.play <judul lagu>`');
      const res = await fetch(`https://www.youtube.com/results?search_query=${encodeURIComponent(rawArgs + ' audio')}`, {
        headers: { 'User-Agent': UA },
      });
      const html = await res.text();
      const ids = [...new Set([...html.matchAll(/"videoId":"([a-zA-Z0-9_-]{11})"/g)].map((m) => m[1]))].slice(0, 3);
      if (!ids.length) return reply(`Lagu *${rawArgs}* tidak ditemukan.`);
      await reply(`🎵 *Hasil Musik: ${rawArgs}*\n${ids.map((id, i) => `${i + 1}. https://youtu.be/${id}`).join('\n')}\n\nGunakan \`.ytmp3 <link>\` untuk mengunduh audionya.`);
    },
  },
];
