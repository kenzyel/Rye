const UA = 'RYE-WhatsApp-Bot/1.0';

async function fetchJson(url, opts = {}) {
  try {
    const res = await fetch(url, {
      ...opts,
      headers: { 'User-Agent': UA, ...(opts.headers || {}) },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export const plugins = [
  {
    name: 'avatarmc',
    aliases: ['mcavatar', 'mcpfp'],
    category: 'stalker',
    cooldownMs: 3000,
    description: 'Ambil avatar/kepala skin Minecraft berdasarkan username (.avatarmc <username>)',
    async execute({ args, msg, reply, whatsapp }) {
      const user = (args[0] || '').replace(/[^a-zA-Z0-9_]/g, '');
      if (!user) return reply('Gunakan: `.avatarmc Notch`');
      const url = `https://mc-heads.net/avatar/${encodeURIComponent(user)}/256`;
      if (whatsapp) {
        return whatsapp.sendMessage(msg.chatId, { image: { url }, caption: `⛏️ *Minecraft Avatar:* ${user}` }, { quoted: msg.raw });
      }
      await reply(`Minecraft Avatar ${user}: ${url}`);
    },
  },
  {
    name: 'robloxstalk',
    aliases: ['rblxstalk', 'rbxstalk', 'robloxfind', 'robloxplayer', 'robloxsearch', 'searchroblox', 'stalkrbx', 'stalkroblox'],
    category: 'stalker',
    cooldownMs: 4000,
    description: 'Intip profil pemain Roblox publik via Roblox API (.robloxstalk <username>)',
    async execute({ args, reply }) {
      const username = (args[0] || '').trim();
      if (!username) return reply('Gunakan: `.robloxstalk builderman`');
      const lookup = await fetchJson('https://users.roblox.com/v1/usernames/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ usernames: [username], excludeBannedUsers: false }),
      });
      const hit = lookup?.data?.[0];
      if (!hit) return reply(`Pemain Roblox *${username}* tidak ditemukan.`);
      const detail = await fetchJson(`https://users.roblox.com/v1/users/${hit.id}`);
      await reply(
        `🟩 *Roblox Profile*\n` +
        `• Username: *${hit.name}* (${hit.displayName})\n` +
        `• ID: \`${hit.id}\`\n` +
        `• Verified: ${hit.hasVerifiedBadge ? 'Ya ✅' : 'Tidak'}\n` +
        `• Dibuat: ${(detail?.created || '-').slice(0, 10)}\n` +
        `• Bio: ${(detail?.description || '-').slice(0, 160)}\n` +
        `• Link: https://www.roblox.com/users/${hit.id}/profile`
      );
    },
  },
  {
    name: 'npmstalk',
    aliases: ['npms', 'stalknpm'],
    category: 'stalker',
    cooldownMs: 3000,
    description: 'Intip detail paket & maintainer di NPM Registry (.npmstalk <nama_paket>)',
    async execute({ args, reply }) {
      const pkg = (args[0] || '').trim();
      if (!pkg) return reply('Gunakan: `.npmstalk express`');
      const data = await fetchJson(`https://registry.npmjs.org/${encodeURIComponent(pkg)}`);
      if (!data?.name) return reply(`Paket NPM *${pkg}* tidak ditemukan.`);
      const latest = data['dist-tags']?.latest || '-';
      await reply(
        `📦 *NPM Package: ${data.name}*\n` +
        `• Versi Terbaru: *${latest}*\n` +
        `• Lisensi: ${data.license || '-'}\n` +
        `• Deskripsi: ${(data.description || '-').slice(0, 180)}\n` +
        `• Link: https://www.npmjs.com/package/${data.name}`
      );
    },
  },
  {
    name: 'countrystalk',
    aliases: ['stalknegara'],
    category: 'stalker',
    cooldownMs: 3000,
    description: 'Intip data lengkap negara via REST Countries API (.countrystalk <negara>)',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) return reply('Gunakan: `.countrystalk indonesia`');
      const arr = await fetchJson(`https://restcountries.com/v3.1/name/${encodeURIComponent(rawArgs)}`);
      const c = arr?.[0];
      if (!c) return reply(`Negara *${rawArgs}* tidak ditemukan.`);
      const curr = Object.values(c.currencies || {}).map((x) => `${x.name} (${x.symbol || '-'})`).join(', ');
      await reply(
        `🌍 *${c.name?.common}* (${c.cca2})\n` +
        `• Ibu Kota: ${c.capital?.[0] || '-'}\n` +
        `• Kawasan: ${c.region} (${c.subregion || '-'})\n` +
        `• Populasi: ${Number(c.population || 0).toLocaleString('id-ID')}\n` +
        `• Mata Uang: ${curr || '-'}`
      );
    },
  },
  {
    name: 'gdstalk',
    aliases: ['stalkgd', 'gdprofile', 'gdlevel', 'levelgd', 'infolevel', 'detailgd', 'dailygd', 'gddaily', 'weeklygd', 'gdweekly', 'gdevent'],
    category: 'stalker',
    cooldownMs: 3000,
    description: 'Intip profil/level Geometry Dash via GDBrowser API (.gdstalk <username>)',
    async execute({ rawArgs, reply }) {
      const q = (rawArgs || 'RobTop').trim();
      const data = await fetchJson(`https://gdbrowser.com/api/profile/${encodeURIComponent(q)}`);
      if (data?.username) {
        return reply(
          `🎮 *Geometry Dash: ${data.username}*\n` +
          `• Stars: ⭐ ${data.stars} | Moons: 🌙 ${data.moons || 0}\n` +
          `• Diamonds: 💎 ${data.diamonds} | Demons: 😈 ${data.demons}\n` +
          `• Creator Points: ${data.cp || 0} | Rank: #${data.rank || '-'}`
        );
      }
      await reply(`🎮 Cek detail Geometry Dash *${q}*: https://gdbrowser.com/u/${encodeURIComponent(q)}`);
    },
  },
  {
    name: 'genshin',
    aliases: ['genshinstalk', 'gi', 'stalkgenshin'],
    category: 'stalker',
    cooldownMs: 4000,
    description: 'Intip profil Genshin Impact publik via Enka.Network (.genshin <UID>)',
    async execute({ args, reply }) {
      const uid = (args[0] || '').replace(/\D/g, '');
      if (uid.length < 9) return reply('Gunakan: `.genshin <9 digit UID>`');
      const data = await fetchJson(`https://enka.network/api/uid/${uid}/?info`);
      const p = data?.playerInfo;
      if (!p) return reply(`Profil Genshin UID \`${uid}\` tidak ditemukan atau sedang privat.`);
      await reply(
        `✨ *Genshin Impact (${uid})*\n` +
        `• Nickname: *${p.nickname}*\n` +
        `• Adventure Rank: *AR ${p.level}* (World Lv.${p.worldLevel || 0})\n` +
        `• Signature: ${p.signature || '-'}\n` +
        `• Achievement: ${p.finishAchievementNum || 0}`
      );
    },
  },
  {
    name: 'ytstalk',
    aliases: ['youtubestalk', 'stalkyt', 'ytpoststalk', 'ytvidstalk', 'ytvstalk', 'stalkpost', 'stalkvideo', 'videostalk', 'communitystalk'],
    category: 'stalker',
    cooldownMs: 3000,
    description: 'Cek info channel/video YouTube publik (.ytstalk <@handle atau query>)',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) return reply('Gunakan: `.ytstalk @MrBeast`');
      const clean = rawArgs.trim().replace(/^@/, '');
      await reply(`📺 *YouTube Channel/Info*\n• Channel: https://www.youtube.com/@${encodeURIComponent(clean)}\n• Pencarian Video: https://www.youtube.com/results?search_query=${encodeURIComponent(rawArgs)}`);
    },
  },
  {
    name: 'mlstalk',
    aliases: ['stalkml', 'nickml', 'ceknickml'],
    category: 'stalker',
    description: 'Cek format ID & Zone Mobile Legends (.mlstalk <user_id> <zone_id>)',
    async execute({ args, reply }) {
      const [uid, zone] = args;
      if (!uid || !zone) return reply('Gunakan: `.mlstalk <user_id> <zone_id>` (contoh: `.mlstalk 12345678 1234`)');
      await reply(`⚔️ *Mobile Legends ID*\n• User ID: \`${uid}\`\n• Zone ID: \`(${zone})\`\n• Format Top-Up: \`${uid} (${zone})\``);
    },
  },
  {
    name: 'ffstalk',
    aliases: ['ff', 'freefireid', 'stalkff'],
    category: 'stalker',
    description: 'Cek format akun Free Fire (.ffstalk <uid>)',
    async execute({ args, reply }) {
      const uid = (args[0] || '').replace(/\D/g, '');
      if (!uid) return reply('Gunakan: `.ffstalk <UID Free Fire>`');
      await reply(`🔥 *Free Fire ID*\n• Player UID: \`${uid}\`\n• Status Format: Valid (${uid.length} digit)`);
    },
  },
  {
    name: 'cocstalk',
    aliases: ['coc', 'stalkcoc'],
    category: 'stalker',
    description: 'Cek profil Clash of Clans publik (.cocstalk <#TAG>)',
    async execute({ args, reply }) {
      const tag = (args[0] || '').replace(/^#/, '').toUpperCase();
      if (!tag) return reply('Gunakan: `.cocstalk #2PP`');
      await reply(`🏰 *Clash of Clans (#${tag})*\n🔗 Profil Stats: https://www.clashofstats.com/players/${encodeURIComponent(tag)}`);
    },
  },
  {
    name: 'discordstalk',
    aliases: ['dcstalk', 'dsstalk', 'stalkdc', 'stalkdiscord', 'cekkdc'],
    category: 'stalker',
    description: 'Ekstrak tanggal pembuatan akun Discord dari Snowflake ID (.discordstalk <user_id>)',
    async execute({ args, reply }) {
      const id = (args[0] || '').replace(/\D/g, '');
      if (id.length < 17) return reply('Gunakan: `.discordstalk <17-19 digit Discord User ID>`');
      const createdMs = Number((BigInt(id) >> 22n) + 1420070400000n);
      const d = new Date(createdMs);
      await reply(`💬 *Discord Snowflake Info*\n• ID: \`${id}\`\n• Akun Dibuat: *${d.toLocaleString('id-ID')}*\n• UTC: ${d.toUTCString()}`);
    },
  },
  {
    name: 'pintereststalk',
    aliases: ['pinterestid', 'stalkpin', 'stalkpinterest'],
    category: 'stalker',
    description: 'Tautan profil publik Pinterest (.pintereststalk <username>)',
    async execute({ args, reply }) {
      const u = (args[0] || '').replace(/^@/, '').trim();
      if (!u) return reply('Gunakan: `.pintereststalk <username>`');
      await reply(`📌 *Pinterest Profile: @${u}*\n🔗 https://www.pinterest.com/${encodeURIComponent(u)}/`);
    },
  },
  {
    name: 'wastalk',
    aliases: ['stalkwa', 'whatsappstalk'],
    category: 'stalker',
    description: 'Cek info dasar nomor WhatsApp (.wastalk <nomor>)',
    async execute({ rawArgs, reply }) {
      const num = rawArgs.replace(/\D/g, '').replace(/^0/, '62');
      if (num.length < 9) return reply('Gunakan: `.wastalk 081234567890`');
      await reply(`📱 *WhatsApp Info*\n• Nomor: +${num}\n• JID: \`${num}@s.whatsapp.net\`\n• Chat Langsung: https://wa.me/${num}`);
    },
  },
  {
    name: 'daftartiktok',
    aliases: ['daftartt', 'regtt'],
    category: 'stalker',
    description: 'Cek tautan profil publik TikTok (.daftartiktok <username>)',
    async execute({ args, reply }) {
      const u = (args[0] || '').replace(/^@/, '').trim();
      if (!u) return reply('Gunakan: `.daftartiktok <username>`');
      await reply(`🎵 *TikTok Profile: @${u}*\n🔗 https://www.tiktok.com/@${encodeURIComponent(u)}`);
    },
  },
];
