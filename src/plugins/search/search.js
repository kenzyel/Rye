export const plugins = [
  {
    name: 'wiki',
    aliases: ['wikipedia', 'wikiid'],
    category: 'pencarian',
    permission: 'tools.use',
    description: 'Cari ringkasan artikel di Wikipedia Indonesia',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) {
        await reply('Format: .wiki <topik>');
        return;
      }
      const url = `https://id.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(rawArgs)}`;
      const res = await fetch(url, { headers: { 'User-Agent': 'RYE-WhatsApp-Bot/1.0' } });
      if (!res.ok) {
        await reply(`Artikel Wikipedia untuk '${rawArgs}' tidak ditemukan.`);
        return;
      }
      const data = await res.json();
      await reply(`*${data.title}*\n\n${data.extract || 'Tidak ada ringkasan.'}\n\n${data.content_urls?.desktop?.page || ''}`);
    },
  },
  {
    name: 'npm',
    aliases: ['npmsearch', 'npmstalk'],
    category: 'pencarian',
    permission: 'tools.use',
    description: 'Cek informasi paket di registry npm',
    async execute({ args, reply }) {
      const pkg = args[0];
      if (!pkg) {
        await reply('Format: .npm <nama_paket>');
        return;
      }
      const res = await fetch(`https://registry.npmjs.org/${encodeURIComponent(pkg)}`);
      if (!res.ok) {
        await reply(`Paket npm '${pkg}' tidak ditemukan.`);
        return;
      }
      const data = await res.json();
      const latest = data['dist-tags']?.latest || '-';
      await reply(
        `*npm: ${data.name}*\nVersi terbaru: ${latest}\nDeskripsi: ${data.description || '-'}\nLisensi: ${data.license || '-'}`
      );
    },
  },
  {
    name: 'ghstalk',
    aliases: ['githubstalk', 'stalkgithub'],
    category: 'stalker',
    permission: 'tools.use',
    description: 'Intip profil publik GitHub (.ghstalk <username>)',
    async execute({ args, reply }) {
      const username = args[0];
      if (!username) {
        await reply('Format: .ghstalk <username>');
        return;
      }
      const res = await fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, {
        headers: { 'User-Agent': 'RYE-WhatsApp-Bot/1.0' },
      });
      if (!res.ok) {
        await reply(`Pengguna GitHub '${username}' tidak ditemukan.`);
        return;
      }
      const u = await res.json();
      await reply(
        [
          `*GitHub: ${u.login}*`,
          `Nama: ${u.name || '-'}`,
          `Bio: ${u.bio || '-'}`,
          `Repo Publik: ${u.public_repos} | Followers: ${u.followers} | Following: ${u.following}`,
          `URL: ${u.html_url}`,
        ].join('\n')
      );
    },
  },
  {
    name: 'gempa',
    aliases: ['bmkggempa', 'infogempa'],
    category: 'pencarian',
    permission: 'tools.use',
    description: 'Info gempa bumi terbaru dari BMKG Indonesia',
    async execute({ reply }) {
      const res = await fetch('https://data.bmkg.go.id/DataMKG/TEWS/autogempa.json');
      if (!res.ok) {
        await reply('Gagal mengambil data BMKG saat ini.');
        return;
      }
      const g = (await res.json())?.Infogempa?.gempa;
      if (!g) {
        await reply('Data gempa BMKG tidak tersedia.');
        return;
      }
      await reply(
        [
          '*Info Gempa Terbaru (BMKG)*',
          `Waktu: ${g.Tanggal} ${g.Jam}`,
          `Magnitudo: *${g.Magnitude}* | Kedalaman: ${g.Kedalaman}`,
          `Wilayah: ${g.Wilayah}`,
          `Potensi: ${g.Potensi}`,
        ].join('\n')
      );
    },
  },
  {
    name: 'animesearch',
    aliases: ['carianime', 'animeinfo'],
    category: 'anime',
    permission: 'tools.use',
    description: 'Cari info anime melalui Jikan/MyAnimeList',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) {
        await reply('Format: .animesearch <judul anime>');
        return;
      }
      const res = await fetch(`https://api.jikan.moe/v4/anime?q=${encodeURIComponent(rawArgs)}&limit=1`);
      if (!res.ok) {
        await reply('Gagal mencari anime saat ini.');
        return;
      }
      const a = (await res.json())?.data?.[0];
      if (!a) {
        await reply(`Anime '${rawArgs}' tidak ditemukan.`);
        return;
      }
      await reply(
        [
          `*${a.title}* (${a.year || '-'})`,
          `Skor: ${a.score || '-'} | Episode: ${a.episodes || '?'} | Status: ${a.status || '-'}`,
          `Sinopsis: ${(a.synopsis || '-').slice(0, 350)}...`,
        ].join('\n')
      );
    },
  },
];
