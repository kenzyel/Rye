const UA = 'RYE-WhatsApp-Bot/1.0';

async function fetchJsonSafe(url) {
  try {
    const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(8000) });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export const plugins = [
  // Web, News, Maps, Code & NPM Search
  {
    name: 'google',
    aliases: ['gsearch', 'wasearch'],
    category: 'pencarian',
    cooldownMs: 3000,
    description: 'Cari informasi web cepat via DuckDuckGo & Wikipedia (.google <query>)',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) return reply('Gunakan: `.google <kata kunci>`');
      const ddg = await fetchJsonSafe(`https://api.duckduckgo.com/?q=${encodeURIComponent(rawArgs)}&format=json&no_html=1`);
      const abstract = ddg?.AbstractText;
      const related = (ddg?.RelatedTopics || []).filter((t) => t?.Text).slice(0, 4).map((t) => `• ${t.Text}`);
      const wiki = await fetchJsonSafe(`https://id.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(rawArgs)}`);
      const body = abstract || wiki?.extract || related.join('\n') || 'Hasil ringkas tidak ditemukan.';
      await reply(`🔎 *Pencarian: ${rawArgs}*\n\n${body.slice(0, 900)}\n\n🔗 https://www.google.com/search?q=${encodeURIComponent(rawArgs)}`);
    },
  },
  {
    name: 'googlenews',
    category: 'pencarian',
    cooldownMs: 4000,
    description: 'Ambil 6 berita utama terbaru dari Google News Indonesia (.googlenews [topik])',
    async execute({ rawArgs, reply }) {
      const url = rawArgs
        ? `https://news.google.com/rss/search?q=${encodeURIComponent(rawArgs)}&hl=id&gl=ID&ceid=ID:id`
        : 'https://news.google.com/rss?hl=id&gl=ID&ceid=ID:id';
      const res = await fetch(url, { headers: { 'User-Agent': UA } });
      const xml = await res.text();
      const items = [...xml.matchAll(/<item>[\s\S]*?<title>(?:<!\[CDATA\[)?(.*?)(?:\]\]>)?<\/title>[\s\S]*?<link>(.*?)<\/link>/g)].slice(0, 6);
      if (!items.length) return reply('Berita tidak ditemukan saat ini.');
      const lines = items.map((m, i) => `${i + 1}. *${m[1].trim()}*\n   ${m[2].trim()}`);
      await reply(`📰 *Berita Terbaru${rawArgs ? `: ${rawArgs}` : ' Indonesia'}*\n\n${lines.join('\n\n')}`);
    },
  },
  {
    name: 'maps',
    aliases: ['carilokasi', 'applemap', 'applemaps'],
    category: 'pencarian',
    cooldownMs: 3000,
    description: 'Cari lokasi & koordinat peta via OpenStreetMap (.maps <nama tempat>)',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) return reply('Gunakan: `.maps Monas Jakarta`');
      const data = await fetchJsonSafe(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(rawArgs)}&format=json&limit=3`);
      if (!data?.length) return reply(`Lokasi *${rawArgs}* tidak ditemukan.`);
      const lines = data.map((p, i) => `${i + 1}. *${p.display_name}*\n   📍 ${p.lat}, ${p.lon}\n   🗺️ https://maps.google.com/?q=${p.lat},${p.lon}`);
      await reply(`🗺️ *Hasil Lokasi: ${rawArgs}*\n\n${lines.join('\n\n')}`);
    },
  },
  {
    name: 'searchcode',
    category: 'pencarian',
    cooldownMs: 4000,
    description: 'Cari repositori kode di GitHub (.searchcode <query>)',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) return reply('Gunakan: `.searchcode whatsapp bot baileys`');
      const data = await fetchJsonSafe(`https://api.github.com/search/repositories?q=${encodeURIComponent(rawArgs)}&per_page=5`);
      const items = data?.items || [];
      if (!items.length) return reply('Repositori tidak ditemukan.');
      await reply(`💻 *GitHub Search: ${rawArgs}*\n\n${items.map((r, i) => `${i + 1}. *${r.full_name}* (⭐ ${r.stargazers_count})\n   ${r.html_url}`).join('\n\n')}`);
    },
  },
  {
    name: 'npmfind',
    aliases: ['npmjs'],
    category: 'pencarian',
    cooldownMs: 3000,
    description: 'Cari paket NPM Registry (.npmfind <nama_paket>)',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) return reply('Gunakan: `.npmfind baileys`');
      const data = await fetchJsonSafe(`https://registry.npmjs.org/-/v1/search?text=${encodeURIComponent(rawArgs)}&size=5`);
      const objs = data?.objects || [];
      if (!objs.length) return reply('Paket NPM tidak ditemukan.');
      await reply(`📦 *NPM Search: ${rawArgs}*\n\n${objs.map((o, i) => `${i + 1}. *${o.package.name}* (v${o.package.version})\n   ${o.package.description || '-'}`).join('\n\n')}`);
    },
  },

  // Music, Spotify, Lyrics & Chords
  {
    name: 'carilagu',
    aliases: ['dlmusik', 'downloadmusik', 'getmusik', 'play4', 'playaudio4', 'playcall', 'playmp4', 'playsaluran', 'playsc', 'playsoundcloud', 'playvid', 'playvideo', 'putar-play2', 'searchthatsong', 'soundmeme2', 'sts', 'call'],
    category: 'pencarian',
    cooldownMs: 3000,
    description: 'Cari lagu, artis & preview musik via iTunes API (.carilagu <judul>)',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) return reply('Gunakan: `.carilagu <judul lagu atau artis>`');
      const data = await fetchJsonSafe(`https://itunes.apple.com/search?term=${encodeURIComponent(rawArgs)}&media=music&limit=5`);
      const list = data?.results || [];
      if (!list.length) return reply(`Lagu *${rawArgs}* tidak ditemukan.`);
      const lines = list.map((t, i) => `${i + 1}. *${t.trackName}* — ${t.artistName}\n   Album: ${t.collectionName || '-'}\n   🔗 ${t.trackViewUrl || '-'}`);
      await reply(`🎵 *Hasil Pencarian Lagu: ${rawArgs}*\n\n${lines.join('\n\n')}`);
    },
  },
  {
    name: 'spotifysearch',
    aliases: ['sp', 'splay', 'spotifyplay', 'spotplay', 'spsearch'],
    category: 'pencarian',
    cooldownMs: 3000,
    description: 'Cari lagu & tautan Spotify (.spotifysearch <judul>)',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) return reply('Gunakan: `.spotifysearch <judul lagu>`');
      const data = await fetchJsonSafe(`https://itunes.apple.com/search?term=${encodeURIComponent(rawArgs)}&media=music&limit=4`);
      const list = data?.results || [];
      const lines = list.map((t, i) => `${i + 1}. *${t.trackName}* — ${t.artistName}`);
      await reply(`🟢 *Spotify Search: ${rawArgs}*\n${lines.join('\n') || 'Tidak ada hasil langsung.'}\n\n🔗 https://open.spotify.com/search/${encodeURIComponent(rawArgs)}`);
    },
  },
  {
    name: 'lyric',
    category: 'pencarian',
    cooldownMs: 4000,
    description: 'Cari lirik lagu (.lyric <artis> - <judul>)',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) return reply('Gunakan: `.lyric Coldplay - Yellow`');
      const [artist, title] = rawArgs.includes('-') ? rawArgs.split('-').map((s) => s.trim()) : ['', rawArgs.trim()];
      if (artist && title) {
        const data = await fetchJsonSafe(`https://api.lyrics.ovh/v1/${encodeURIComponent(artist)}/${encodeURIComponent(title)}`);
        if (data?.lyrics) return reply(`🎤 *Lirik: ${artist} - ${title}*\n\n${data.lyrics.slice(0, 1800)}`);
      }
      await reply(`🎤 Lirik langsung tidak ditemukan. Cari di: https://genius.com/search?q=${encodeURIComponent(rawArgs)}`);
    },
  },
  {
    name: 'chord',
    aliases: ['chords', 'kunci', 'kuncigitar'],
    category: 'pencarian',
    cooldownMs: 4000,
    description: 'Cari kunci gitar dasar sebuah lagu (.chord <judul lagu>)',
    async execute({ rawArgs, user, reply, aiService }) {
      if (!rawArgs) return reply('Gunakan: `.chord Peterpan Semua Tentang Kita`');
      try {
        const res = await aiService.chat({
          userId: user?.id ?? null,
          messages: [{ role: 'user', content: `Berikan progresi chord gitar singkat (Intro, Verse, Chorus) untuk lagu "${rawArgs}".` }],
        });
        return reply(`🎸 *Chord Gitar: ${rawArgs}*\n\n${res.text}`);
      } catch {
        await reply(`🎸 Cari chord di: https://www.chordtela.com/?s=${encodeURIComponent(rawArgs)}`);
      }
    },
  },

  // Movies, Drama, Anime & Manga Search
  {
    name: 'film',
    aliases: ['carifilm', 'carimovie', 'filmdetail', 'filmget', 'filminfo', 'getfilm', 'imdb', 'imdbinfo', 'lk21', 'movie', 'movieku', 'nonton'],
    category: 'pencarian',
    cooldownMs: 3000,
    description: 'Cari info film & serial via iTunes/TVMaze (.film <judul>)',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) return reply('Gunakan: `.film Interstellar`');
      const data = await fetchJsonSafe(`https://itunes.apple.com/search?term=${encodeURIComponent(rawArgs)}&media=movie&limit=4`);
      const list = data?.results || [];
      if (!list.length) return reply(`Film *${rawArgs}* tidak ditemukan.`);
      const lines = list.map((m, i) => `${i + 1}. *${m.trackName}* (${(m.releaseDate || '').slice(0, 4)})\n   Genre: ${m.primaryGenreName || '-'}\n   ${(m.shortDescription || m.longDescription || '').slice(0, 120)}`);
      await reply(`🎬 *Hasil Film: ${rawArgs}*\n\n${lines.join('\n\n')}`);
    },
  },
  {
    name: 'drama',
    aliases: ['dramabox', 'dramamelolo', 'dramasearch', 'melolo', 'melolodrama'],
    category: 'pencarian',
    cooldownMs: 3000,
    description: 'Cari info drama & serial TV via TVMaze (.drama <judul>)',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) return reply('Gunakan: `.drama Squid Game`');
      const list = await fetchJsonSafe(`https://api.tvmaze.com/search/shows?q=${encodeURIComponent(rawArgs)}`);
      if (!list?.length) return reply(`Drama *${rawArgs}* tidak ditemukan.`);
      const lines = list.slice(0, 4).map((x, i) => `${i + 1}. *${x.show.name}* (⭐ ${x.show.rating?.average || '-'})\n   Genre: ${(x.show.genres || []).join(', ') || '-'}\n   🔗 ${x.show.url}`);
      await reply(`📺 *Hasil Drama/Serial: ${rawArgs}*\n\n${lines.join('\n\n')}`);
    },
  },
  {
    name: 'searchanime',
    aliases: ['anime-checker', 'animeapaini', 'animechecker', 'animelink', 'sauceanime', 'whatanime', 'donghua', 'donghuadetail', 'meigen', 'meigens'],
    category: 'pencarian',
    cooldownMs: 3000,
    description: 'Cari anime & donghua lengkap via Jikan/MAL (.searchanime <judul>)',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) return reply('Gunakan: `.searchanime Frieren`');
      const data = await fetchJsonSafe(`https://api.jikan.moe/v4/anime?q=${encodeURIComponent(rawArgs)}&limit=4`);
      const list = data?.data || [];
      if (!list.length) return reply(`Anime *${rawArgs}* tidak ditemukan.`);
      const lines = list.map((a, i) => `${i + 1}. *${a.title}* (⭐ ${a.score || '-'} | ${a.episodes || '?'} eps)\n   🔗 ${a.url}`);
      await reply(`🌸 *Pencarian Anime: ${rawArgs}*\n\n${lines.join('\n\n')}`);
    },
  },
  {
    name: 'komiku',
    aliases: ['bacamanga', 'komikindo', 'mangalist', 'mangaread', 'mangatoon', 'mangatoonsearch', 'mread', 'mtoon', 'readmanga', 'searchmangatoon'],
    category: 'pencarian',
    cooldownMs: 3000,
    description: 'Cari manga & komik via Jikan Manga API (.komiku <judul>)',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) return reply('Gunakan: `.komiku One Piece`');
      const data = await fetchJsonSafe(`https://api.jikan.moe/v4/manga?q=${encodeURIComponent(rawArgs)}&limit=4`);
      const list = data?.data || [];
      if (!list.length) return reply(`Manga *${rawArgs}* tidak ditemukan.`);
      const lines = list.map((m, i) => `${i + 1}. *${m.title}* (⭐ ${m.score || '-'} | ${m.chapters || '?'} ch)\n   🔗 ${m.url}`);
      await reply(`📚 *Pencarian Manga: ${rawArgs}*\n\n${lines.join('\n\n')}`);
    },
  },

  // Images, Pinterest, TikTok & Stickers Search
  {
    name: 'gimage',
    aliases: ['bingimage', 'bingimg', 'carigambar', 'image', 'imagesearch', 'caripixiv', 'pixiv', 'pixivsearch'],
    category: 'pencarian',
    cooldownMs: 4000,
    description: 'Cari gambar publik via Wikimedia Commons (.gimage <kata kunci>)',
    async execute({ rawArgs, msg, reply, whatsapp }) {
      if (!rawArgs) return reply('Gunakan: `.gimage gunung bromo`');
      const data = await fetchJsonSafe(`https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(rawArgs)}&gsrnamespace=6&gsrlimit=3&prop=imageinfo&iiprop=url&format=json`);
      const pages = Object.values(data?.query?.pages || {});
      const imgUrl = pages.find((p) => p.imageinfo?.[0]?.url && /\.(jpg|jpeg|png)$/i.test(p.imageinfo[0].url))?.imageinfo?.[0]?.url;
      if (imgUrl && whatsapp) {
        return whatsapp.sendMessage(msg.chatId, { image: { url: imgUrl }, caption: `🖼️ Hasil gambar: *${rawArgs}*` }, { quoted: msg.raw });
      }
      await reply(`🖼️ Cari gambar *${rawArgs}*:\nhttps://www.google.com/search?tbm=isch&q=${encodeURIComponent(rawArgs)}`);
    },
  },
  {
    name: 'pinterestsearch',
    aliases: ['pin2', 'pindlrich', 'pinlive', 'pinlive2', 'pinrich', 'pins', 'pins2', 'pinsearch', 'pinsearch2', 'pinsr', 'pinsrich', 'pinstalk', 'pinterest2', 'pinterestrich', 'pinterestsearch2', 'pinterestv', 'pinterestvideo', 'pinv', 'pinvid', 'pinvideo', 'pinz', 'ps'],
    category: 'pencarian',
    cooldownMs: 3000,
    description: 'Cari inspirasi gambar & video di Pinterest (.pinterestsearch <kata kunci>)',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) return reply('Gunakan: `.pinterestsearch aesthetic wallpaper`');
      await reply(`📌 *Pencarian Pinterest: ${rawArgs}*\n🔗 https://www.pinterest.com/search/pins/?q=${encodeURIComponent(rawArgs)}\n\nSetelah menemukan pin yang disukai, unduh dengan \`.pinterest <url>\`.`);
    },
  },
  {
    name: 'searchtiktok',
    aliases: ['playtiktok', 'searchtiktokfoto', 'tiktokfoto', 'tiktokplay', 'tiktoksearchvideo', 'ttfoto', 'ttphotosearch', 'ttplay', 'ttrepost', 'ptvs', 'ptvsearch', 'clip'],
    category: 'pencarian',
    cooldownMs: 4000,
    description: 'Cari video & foto TikTok via TikWM (.searchtiktok <kata kunci>)',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) return reply('Gunakan: `.searchtiktok kucing lucu`');
      const data = await fetchJsonSafe(`https://www.tikwm.com/api/feed/search?keywords=${encodeURIComponent(rawArgs)}&count=5`);
      const vids = data?.data?.videos || [];
      if (!vids.length) return reply(`Tidak ada hasil TikTok untuk *${rawArgs}*.`);
      const lines = vids.map((v, i) => `${i + 1}. *${(v.title || 'Tanpa judul').slice(0, 60)}*\n   👤 ${v.author?.nickname || '-'} | https://www.tiktok.com/@${v.author?.unique_id || 'user'}/video/${v.video_id}`);
      await reply(`🎵 *TikTok Search: ${rawArgs}*\n\n${lines.join('\n\n')}`);
    },
  },
  {
    name: 'stickerfind',
    aliases: ['sigstick', 'stickerwa', 'stikerwa', 'stkrwa', 'wassticker'],
    category: 'pencarian',
    cooldownMs: 3000,
    description: 'Cari pack stiker WhatsApp (.stickerfind <kata kunci>)',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) return reply('Gunakan: `.stickerfind pentol`');
      await reply(`🎨 *Cari Stiker: ${rawArgs}*\n🔗 https://www.sigstick.com/search?q=${encodeURIComponent(rawArgs)}\n\nAtau buat stiker sendiri langsung di RYE dengan \`.sticker\`, \`.brat\`, atau \`.audiosticker\`!`);
    },
  },

  // Apps, Specs, Fonts, Recipes, Education, Games & Profiles
  {
    name: 'apk',
    aliases: ['an1', 'an1dl', 'an1get', 'android1', 'android1-get', 'apkcombo', 'apkmod', 'apkmod-get', 'apkmodget', 'apkp', 'apkpremium', 'apkpure', 'apksearch', 'apkz', 'apkzoic', 'getapkmod', 'modapk2', 'uptodown'],
    category: 'pencarian',
    cooldownMs: 3000,
    description: 'Cari aplikasi & game Android (.apk <nama aplikasi>)',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) return reply('Gunakan: `.apk Minecraft`');
      const q = encodeURIComponent(rawArgs);
      await reply(`📱 *Pencarian Aplikasi: ${rawArgs}*\n• Play Store: https://play.google.com/store/search?q=${q}&c=apps\n• APKPure: https://apkpure.com/search?q=${q}\n• Uptodown: https://en.uptodown.com/android/search?q=${q}`);
    },
  },
  {
    name: 'spekhp',
    aliases: ['gsm', 'gsmarena', 'phonespec', 'spek', 'spesifikasi', 'advance-comparation', 'bandingkan-device', 'compare'],
    category: 'pencarian',
    cooldownMs: 4000,
    description: 'Cek & bandingkan spesifikasi HP (.spekhp <nama HP>)',
    async execute({ rawArgs, user, reply, aiService }) {
      if (!rawArgs) return reply('Gunakan: `.spekhp Samsung S24 Ultra` atau `.compare iPhone 15 vs S24`');
      try {
        const res = await aiService.chat({
          userId: user?.id ?? null,
          messages: [{ role: 'user', content: `Berikan ringkasan spesifikasi utama (Layar, Chipset, RAM/Storage, Kamera, Baterai) untuk: ${rawArgs}.` }],
        });
        return reply(`📱 *Spesifikasi: ${rawArgs}*\n\n${res.text}`);
      } catch {
        await reply(`📱 Cek spesifikasi di GSMArena: https://www.gsmarena.com/results.php3?sQuickSearch=yes&sName=${encodeURIComponent(rawArgs)}`);
      }
    },
  },
  {
    name: 'dafont',
    aliases: ['dafont-ambil', 'fontambil', 'nerdfont', 'nerdfont-ambil'],
    category: 'pencarian',
    description: 'Cari font gratis di DaFont & NerdFonts (.dafont <nama font>)',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) return reply('Gunakan: `.dafont cyberpunk`');
      const q = encodeURIComponent(rawArgs);
      await reply(`🔤 *Pencarian Font: ${rawArgs}*\n• DaFont: https://www.dafont.com/search.php?q=${q}\n• Google Fonts: https://fonts.google.com/?query=${q}\n• NerdFonts: https://www.nerdfonts.com/font-downloads`);
    },
  },
  {
    name: 'resep',
    aliases: ['caramasak', 'resepmasak', 'resepmasakan'],
    category: 'pencarian',
    cooldownMs: 3000,
    description: 'Cari resep masakan via TheMealDB API (.resep <nama makanan>)',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) return reply('Gunakan: `.resep Rendang` atau `.resep Pasta`');
      const data = await fetchJsonSafe(`https://www.themealdb.com/api/json/v1/1/search.php?s=${encodeURIComponent(rawArgs)}`);
      const meal = data?.meals?.[0];
      if (!meal) return reply(`🍳 Resep *${rawArgs}* tidak ada di TheMealDB. Coba tanya AI: \`.ai resep ${rawArgs}\``);
      await reply(`🍳 *${meal.strMeal}* (${meal.strArea} • ${meal.strCategory})\n\n${(meal.strInstructions || '').slice(0, 900)}`);
    },
  },
  {
    name: 'brainly',
    aliases: ['brain', 'jawab'],
    category: 'pencarian',
    cooldownMs: 4000,
    description: 'Bantu jawab soal pelajaran dengan penjelasan (.brainly <soal>)',
    async execute({ rawArgs, user, reply, aiService }) {
      if (!rawArgs) return reply('Gunakan: `.brainly Jelaskan fotosintesis`');
      const res = await aiService.chat({
        userId: user?.id ?? null,
        messages: [{ role: 'user', content: `Jawab soal pelajaran berikut dengan penjelasan singkat dan mudah dipahami:\n${rawArgs}` }],
      });
      await reply(`🎓 *Jawaban:*\n${res.text}`);
    },
  },
  {
    name: 'pddikti',
    aliases: ['carimahasiswa', 'dikti'],
    category: 'pencarian',
    description: 'Tautan pencarian data mahasiswa & kampus resmi PDDIKTI (.pddikti <nama>)',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) return reply('Gunakan: `.pddikti <nama mahasiswa atau kampus>`');
      await reply(`🎓 *Portal PDDIKTI*\nCari *${rawArgs}* di: https://pddikti.kemdiktisaintek.go.id/search/${encodeURIComponent(rawArgs)}`);
    },
  },
  {
    name: 'infoloker',
    category: 'pencarian',
    description: 'Cari info lowongan kerja Indonesia (.infoloker <posisi/kota>)',
    async execute({ rawArgs, reply }) {
      const q = encodeURIComponent(rawArgs || 'IT Jakarta');
      await reply(`💼 *Info Lowongan Kerja: ${rawArgs || 'Terbaru'}*\n• Glints: https://glints.com/id/opportunities/jobs/explore?keyword=${q}\n• JobStreet: https://id.jobstreet.com/id/${q}-jobs\n• LinkedIn: https://www.linkedin.com/jobs/search/?keywords=${q}`);
    },
  },
  {
    name: 'jadwalpuasa',
    category: 'pencarian',
    description: 'Panduan jadwal puasa sunnah & cek imsakiyah',
    async execute({ reply }) {
      await reply('🌙 *Jadwal Puasa*\n• Senin & Kamis: setiap pekan\n• Ayyamul Bidh: tanggal 13, 14, 15 Hijriyah\n• Cek jadwal sholat & imsak kota kamu dengan `.jadwalsholat <kota>`.');
    },
  },
  {
    name: 'gdsearch',
    aliases: ['carigd', 'gdcoins', 'gdcreators', 'gddemons', 'gddiamonds', 'gdlb', 'gdleaderboard', 'gdmoons', 'gdstars', 'gdtop', 'objectgeometrydash', 'objgd', 'objgdsearch', 'searchgd', 'searchlevel', 'searchobjgd'],
    category: 'pencarian',
    description: 'Cari level & leaderboard Geometry Dash (.gdsearch <nama level>)',
    async execute({ rawArgs, reply }) {
      const q = rawArgs || 'Bloodbath';
      await reply(`🎮 *Geometry Dash Browser*\nCari *${q}*: https://gdbrowser.com/search/${encodeURIComponent(q)}\nLeaderboard: https://gdbrowser.com/leaderboard`);
    },
  },
  {
    name: 'mcpe',
    aliases: ['mcaddons', 'mcmap', 'mcpedl', 'mcpesearch', 'searchmcpe'],
    category: 'pencarian',
    description: 'Cari addon, shader & map Minecraft Bedrock di MCPEDL (.mcpe <kata kunci>)',
    async execute({ rawArgs, reply }) {
      const q = rawArgs || 'shader';
      await reply(`⛏️ *MCPEDL Search: ${q}*\n🔗 https://mcpedl.com/?s=${encodeURIComponent(q)}`);
    },
  },
  {
    name: 'toproblox',
    category: 'pencarian',
    description: 'Daftar game Roblox paling populer saat ini',
    async execute({ reply }) {
      await reply('🟩 *Top Game Roblox Populer*\n1. Brookhaven RP\n2. Blox Fruits\n3. Grow a Garden\n4. Adopt Me!\n5. Dress To Impress\n6. Doors\n🔗 https://www.roblox.com/charts');
    },
  },
  {
    name: 'prompthero',
    aliases: ['cariprompt', 'promptcari', 'promptsearch', 'searchprompt'],
    category: 'pencarian',
    description: 'Cari inspirasi prompt AI di PromptHero (.prompthero <tema>)',
    async execute({ rawArgs, reply }) {
      const q = rawArgs || 'cyberpunk anime';
      await reply(`✨ *PromptHero Search: ${q}*\n🔗 https://prompthero.com/search?q=${encodeURIComponent(q)}\nAtau buat prompt otomatis dengan \`.genprompt ${q}\`!`);
    },
  },
  {
    name: 'findgrup',
    aliases: ['grupwa', 'searchgrup'],
    category: 'pencarian',
    description: 'Tips & tautan pencarian komunitas grup WhatsApp (.findgrup <topik>)',
    async execute({ rawArgs, reply }) {
      const q = rawArgs || 'coding indonesia';
      await reply(`👥 *Pencarian Grup: ${q}*\n🔗 https://www.google.com/search?q=site:chat.whatsapp.com+${encodeURIComponent(q)}`);
    },
  },
  {
    name: 'amfind',
    aliases: ['jh-amfind', 'mltour', 'pch', 'pap', 'papcewe', 'papcowo', 'papfemboy'],
    category: 'pencarian',
    description: 'Cari preset, referensi foto estetik & anime aman (.amfind <kata kunci>)',
    async execute({ rawArgs, msg, reply, whatsapp }) {
      const q = rawArgs || 'aesthetic portrait';
      const data = await fetchJsonSafe('https://api.waifu.pics/sfw/waifu');
      if (data?.url && whatsapp) {
        return whatsapp.sendMessage(msg.chatId, { image: { url: data.url }, caption: `✨ Referensi: *${q}*` }, { quoted: msg.raw });
      }
      await reply(`✨ Cari referensi *${q}*: https://www.pinterest.com/search/pins/?q=${encodeURIComponent(q)}`);
    },
  },
  {
    name: 'tgstalk',
    aliases: ['stalktg', 'stalktgch', 'stalktggroup', 'tgchstalk', 'tggroupstalk', 'tgram', 'stalkgi', 'stalkjkt', 'jkt48stalk', 'jktstalk', 'stalktiktok', 'stalkttrepost', 'stalkwach', 'wachstalk'],
    category: 'pencarian',
    description: 'Cek profil publik Telegram/Sosmed (.tgstalk <username>)',
    async execute({ rawArgs, reply }) {
      const u = (rawArgs || '').replace(/^@/, '').trim();
      if (!u) return reply('Gunakan: `.tgstalk <username>`');
      await reply(`🔍 *Profil Publik: @${u}*\n• Telegram: https://t.me/${u}\n• TikTok: https://www.tiktok.com/@${u}\n• Instagram: https://www.instagram.com/${u}`);
    },
  },
];
