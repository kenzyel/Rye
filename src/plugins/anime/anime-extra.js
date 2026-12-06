export const plugins = [
  {
    name: 'topanime',
    aliases: ['animerank'],
    category: 'anime',
    permission: 'tools.use',
    description: 'Tampilkan 5 anime peringkat teratas MyAnimeList',
    async execute({ reply }) {
      const res = await fetch('https://api.jikan.moe/v4/top/anime?limit=5');
      if (!res.ok) return reply('Gagal mengambil data Top Anime saat ini.');
      const list = (await res.json())?.data || [];
      const lines = list.map((a, i) => `${i + 1}. *${a.title}* — ⭐ ${a.score || '-'} (${a.episodes || '?'} eps)`);
      await reply(`*Top 5 Anime (MAL)*\n${lines.join('\n')}`);
    },
  },
  {
    name: 'animeseason',
    aliases: ['animelatest', 'musimanime'],
    category: 'anime',
    permission: 'tools.use',
    description: 'Daftar 5 anime populer yang sedang tayang musim ini',
    async execute({ reply }) {
      const res = await fetch('https://api.jikan.moe/v4/seasons/now?limit=5');
      if (!res.ok) return reply('Gagal mengambil data anime musim ini.');
      const list = (await res.json())?.data || [];
      const lines = list.map((a, i) => `${i + 1}. *${a.title}* — ⭐ ${a.score || '-'}`);
      await reply(`*Anime Tayang Musim Ini*\n${lines.join('\n')}`);
    },
  },
  {
    name: 'animechar',
    aliases: ['karakter'],
    category: 'anime',
    permission: 'tools.use',
    description: 'Cari info karakter anime (.animechar <nama>)',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) return reply('Format: .animechar <nama karakter>');
      const res = await fetch(`https://api.jikan.moe/v4/characters?q=${encodeURIComponent(rawArgs)}&limit=1`);
      if (!res.ok) return reply('Gagal mencari karakter anime.');
      const c = (await res.json())?.data?.[0];
      if (!c) return reply(`Karakter '${rawArgs}' tidak ditemukan.`);
      await reply(`*${c.name}* (${c.name_kanji || '-'})\nFavorites: ${c.favorites}\nTentang: ${(c.about || '-').slice(0, 350)}...`);
    },
  },
  {
    name: 'waifu',
    aliases: ['neko'],
    category: 'anime',
    permission: 'media.use',
    cooldownMs: 3000,
    description: 'Kirim gambar anime SFW acak (waifu / neko)',
    async execute({ command, msg, reply, whatsapp }) {
      const type = command === 'neko' ? 'neko' : 'waifu';
      const res = await fetch(`https://api.waifu.pics/sfw/${type}`);
      if (!res.ok) return reply('Gagal mengambil gambar anime.');
      const { url } = await res.json();
      if (whatsapp && url) {
        await whatsapp.sendMessage(msg.chatId, { image: { url }, caption: `Random ${type} (SFW)` }, { quoted: msg.raw });
      } else {
        await reply(url || 'URL tidak ditemukan.');
      }
    },
  },
];
