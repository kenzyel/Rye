import fs from 'node:fs';
import path from 'node:path';
import { getDevice } from '@whiskeysockets/baileys';

const CATEGORY_META = {
  info: { icon: 'ℹ️', label: 'INFO' },
  profil: { icon: '👤', label: 'PROFIL' },
  ai: { icon: '🤖', label: 'AI & ASISTEN' },
  memory: { icon: '🧠', label: 'MEMORY' },
  group: { icon: '👥', label: 'GRUP' },
  sticker: { icon: '🎨', label: 'STIKER' },
  gambar: { icon: '🖼️', label: 'GAMBAR' },
  maker: { icon: '🛠️', label: 'MAKER' },
  audio: { icon: '🎧', label: 'AUDIO' },
  video: { icon: '🎬', label: 'VIDEO' },
  dokumen: { icon: '📄', label: 'DOKUMEN' },
  downloader: { icon: '📥', label: 'DOWNLOADER' },
  pencarian: { icon: '🔎', label: 'PENCARIAN' },
  stalker: { icon: '🕵️', label: 'STALKER' },
  anime: { icon: '🌸', label: 'ANIME' },
  tools: { icon: '🧰', label: 'TOOLS' },
  islami: { icon: '🕌', label: 'ISLAMI' },
  primbon: { icon: '📜', label: 'PRIMBON' },
  fun: { icon: '🎉', label: 'FUN' },
  'cek-cekan': { icon: '🔮', label: 'CEK-CEKAN' },
  games: { icon: '🎮', label: 'GAMES' },
  rpg: { icon: '⚔️', label: 'RPG & EKONOMI' },
  saluran: { icon: '📢', label: 'SALURAN' },
  toko: { icon: '🛒', label: 'TOKO' },
  panel: { icon: '🖥️', label: 'PANEL' },
  broadcast: { icon: '📡', label: 'BROADCAST' },
  admin: { icon: '🛡️', label: 'ADMIN' },
  owner: { icon: '👑', label: 'OWNER' },
};

function formatClockUptime(startedAt) {
  const totalSec = startedAt ? Math.max(0, Math.floor((Date.now() - startedAt.getTime()) / 1000)) : 0;
  const h = String(Math.floor(totalSec / 3600)).padStart(2, '0');
  const m = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
  const s = String(totalSec % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

function getCatMeta(cat) {
  return CATEGORY_META[cat] || { icon: '📌', label: String(cat || 'GENERAL').toUpperCase() };
}

function resolveBannerPath(config, settingsRepo) {
  const custom = settingsRepo?.get('menu_banner_path');
  if (custom && fs.existsSync(custom)) return custom;
  for (const filename of ['rye-banner.jpg', 'rye-banner.png']) {
    const candidate = path.join(config.rootDir, 'storage', 'assets', filename);
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

function getBotVersion(rootDir) {
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
    return pkg.version || '1.0.0';
  } catch {
    return '1.0.0';
  }
}

function detectDevice(messageId) {
  try {
    return getDevice(messageId || '') || 'unknown';
  } catch {
    return 'unknown';
  }
}

function buildModernMenuBody({ bot, db, msg, totalCmds }) {
  const status = bot.getStatus();
  const version = getBotVersion(bot.config.rootDir);
  const totalUsers = db ? db.prepare('SELECT COUNT(*) AS c FROM users').get()?.c || 1 : 1;
  const device = detectDevice(msg?.messageId);
  const modeIcon = status.mode === 'public' ? '🌍' : '🔒';
  const modeLabel = status.mode.charAt(0).toUpperCase() + status.mode.slice(1);

  return [
    `╭────────────────────✧`,
    `│ 👑 Nama Bot : *${status.name}*`,
    `│ 🆙 Versi    : ${version}`,
    `│ ⚙️ Total Fitur : ${totalCmds} Perintah`,
    `│ ⏳ Aktif    : ${formatClockUptime(status.startedAt)}`,
    `│ 👥 Pengguna : ${totalUsers}`,
    `│ 🔐 Mode     : ${modeLabel} ${modeIcon}`,
    `│ 📱 Device kamu : ${device}`,
    `╰────────────────────✧`,
    ``,
    `📂 Silakan pilih kategori menu di bawah ini:`,
  ].join('\n');
}

function formatTitleCase(str) {
  return String(str || 'General')
    .split(/[-_\s]+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}

function inferArgHint(cmd) {
  const desc = String(cmd.description || '');
  const angleMatch = desc.match(/<([^<>]{1,22})>/);
  if (angleMatch) {
    const raw = angleMatch[1].trim().toLowerCase();
    if (raw.includes('url') || raw.includes('link')) return ' <url>';
    if (raw.includes('prompt')) return ' <prompt>';
    if (raw.includes('teks') || raw.includes('pesan') || raw.includes('pertanyaan') || raw.includes('kata')) return ' <query>';
    return ` <${raw.split('|')[0].trim()}>`;
  }
  const lower = desc.toLowerCase();
  if (/(balas|reply|kirim).*(gambar|foto|video|audio|stiker|dokumen|pdf|file)/.test(lower)) {
    return ' <reply>';
  }
  if (cmd.category === 'gambar' || cmd.category === 'audio' || cmd.category === 'video') {
    return ' <reply>';
  }
  if (cmd.category === 'ai') return ' <query>';
  if (cmd.category === 'downloader') return ' <url>';
  return '';
}

function buildInfoHeader({ msg, user, config, totalCmds }) {
  const name = msg?.pushName || user?.name || 'Kak';
  const roleLabel = String(user?.role_name || 'member').toUpperCase();
  const ownerName = config.bot?.ownerName || 'Owner';
  return [
    `*❐ INFO*`,
    `❏ Hai Kak : ${name}`,
    `❏ Role : ✧ ${roleLabel} ✧`,
    `❏ Owner : ${ownerName}`,
    `❏ Library : Baileys`,
    `❏ Total Fitur : ${totalCmds} Perintah`,
    `❏ Akses : [Grup] khusus grup • [PC] khusus pribadi`,
  ].join('\n');
}

function getScopeTag(cmd) {
  if (cmd.scope === 'group' || cmd.groupOnly) return ' [Grup]';
  if (cmd.scope === 'private' || cmd.privateOnly) return ' [PC]';
  return '';
}

function expandCommandEntries(cmds) {
  const seen = new Set();
  const entries = [];
  for (const c of cmds) {
    const hint = inferArgHint(c);
    const scopeTag = getScopeTag(c);
    const names = [c.name, ...(Array.isArray(c.aliases) ? c.aliases : [])];
    for (const rawName of names) {
      const name = String(rawName || '').trim().toLowerCase();
      if (!name || seen.has(name)) continue;
      seen.add(name);
      entries.push({ name, hint, scopeTag });
    }
  }
  return entries.sort((a, b) => a.name.localeCompare(b.name));
}

function formatCategoryBox(cat, cmds, prefix) {
  const title = `${formatTitleCase(cat)} Menu`;
  const expanded = expandCommandEntries(cmds);
  return [
    `┌─── • *${title}*`,
    `│`,
    ...expanded.map((e) => `│ ◦ _${prefix}${e.name}${e.hint}_${e.scopeTag}`),
    `└─────────────── •`,
  ].join('\n');
}

async function sendMenuFallback({ text, msg, reply, whatsapp, config, settingsRepo }) {
  const bannerPath = resolveBannerPath(config, settingsRepo);
  if (whatsapp && bannerPath && text.length <= 950) {
    try {
      const image = fs.readFileSync(bannerPath);
      await whatsapp.sendMessage(msg.chatId, { image, caption: text }, { quoted: msg.raw });
      return;
    } catch {
      // Fallback to text reply
    }
  }
  await reply(text);
}

export const plugins = [
  {
    name: 'ping',
    aliases: ['p'],
    category: 'info',
    description: 'Cek respons dan latensi bot',
    cooldownMs: 2000,
    async execute({ reply, msg }) {
      const msgMs = msg.timestamp ? msg.timestamp * 1000 : Date.now();
      const latency = Math.max(0, Date.now() - msgMs);
      await reply(`⚡ *Pong!* Bot aktif (latensi ~${latency}ms).`);
    },
  },
  {
    name: 'info',
    aliases: ['botinfo', 'status'],
    category: 'info',
    description: 'Tampilkan status dan informasi bot RYE',
    cooldownMs: 3000,
    async execute({ reply, bot, commandHandler, user }) {
      const status = bot.getStatus();
      const lines = [
        `╭───〔 *INFO ${status.name}* 〕───╮`,
        `│ Mode    : ${status.mode}`,
        `│ Aktif   : ${formatClockUptime(status.startedAt)}`,
        `│ Modul   : ${status.modules.length} aktif`,
        `│ Perintah: ${commandHandler.listCommands().length} terdaftar`,
        `│ Role    : ${user.role_name}`,
        `╰────────────────────╯`,
      ];
      await reply(lines.join('\n'));
    },
  },
  {
    name: 'menu',
    aliases: ['help'],
    category: 'info',
    description: 'Tampilkan menu interaktif dengan banner (.menu, .menu <kategori>, .menu all)',
    cooldownMs: 2000,
    async execute({ args, msg, user, reply, bot, db, prefix, commandHandler, config, settingsRepo, whatsapp }) {
      const arg = args[0]?.toLowerCase();
      const all = commandHandler.listCommands();

      const grouped = new Map();
      for (const cmd of all) {
        const cat = cmd.category || 'general';
        if (!grouped.has(cat)) grouped.set(cat, []);
        grouped.get(cat).push(cmd);
      }

      const totalExpanded = [...grouped.values()].reduce(
        (sum, cmds) => sum + expandCommandEntries(cmds).length,
        0
      );

      // Mode 1: Interactive Main Menu (default `.menu`)
      if (!arg) {
        const body = buildModernMenuBody({
          bot,
          db,
          msg,
          totalCmds: totalExpanded,
        });

        const rows = [...grouped.entries()]
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([cat, cmds]) => {
            const meta = getCatMeta(cat);
            const count = expandCommandEntries(cmds).length;
            return {
              header: `${meta.icon} ${meta.label}`,
              title: `${meta.icon} Menu ${meta.label}`,
              description: `${count} perintah tersedia`,
              id: `${prefix}menu ${cat}`,
            };
          });

        const bannerPath = resolveBannerPath(config, settingsRepo);
        const imageBuffer = bannerPath ? fs.readFileSync(bannerPath) : null;

        if (whatsapp && typeof whatsapp.sendInteractiveMenu === 'function') {
          try {
            const sent = await whatsapp.sendInteractiveMenu(msg.chatId, {
              body,
              footer: config.bot.name,
              imageBuffer,
              quoted: msg.raw,
              buttons: [
                {
                  name: 'single_select',
                  buttonParamsJson: JSON.stringify({
                    title: 'Daftar Menu',
                    sections: [
                      {
                        title: `Kategori Fitur ${config.bot.name}`,
                        rows,
                      },
                    ],
                  }),
                },
                {
                  name: 'quick_reply',
                  buttonParamsJson: JSON.stringify({
                    display_text: 'All Menu 📂',
                    id: `${prefix}menu all`,
                  }),
                },
                {
                  name: 'quick_reply',
                  buttonParamsJson: JSON.stringify({
                    display_text: 'Owner 👑',
                    id: `${prefix}owner`,
                  }),
                },
              ],
            });
            if (sent) return;
          } catch {
            // Fall through to text/image fallback
          }
        }

        // Fallback for non-interactive / test environments
        const catLines = [...grouped.entries()]
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([cat, cmds]) => {
            const meta = getCatMeta(cat);
            const count = expandCommandEntries(cmds).length;
            return `│ ${meta.icon} *${meta.label}* (${count}) — \`${prefix}menu ${cat}\``;
          });
        const fallbackText = [
          body,
          '',
          `╭───〔 *DAFTAR KATEGORI* 〕───╮`,
          ...catLines,
          `╰──────────────────────────╯`,
        ].join('\n');

        await sendMenuFallback({ text: fallbackText, msg, reply, whatsapp, config, settingsRepo });
        return;
      }

      // Mode 2: All commands (`.menu all`)
      if (arg === 'all') {
        const header = buildInfoHeader({ msg, user, config, totalCmds: totalExpanded });
        const boxes = [...grouped.entries()]
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([cat, cmds]) => formatCategoryBox(cat, cmds, prefix));

        const fullText = [header, '', ...boxes].join('\n\n');
        await reply(fullText);
        return;
      }

      // Mode 3: Single category detail (`.menu <kategori>`)
      const cmds = grouped.get(arg);
      if (!cmds) {
        await reply(`Kategori *${arg}* tidak ditemukan.\nKetik \`${prefix}menu\` untuk melihat daftar kategori.`);
        return;
      }

      const header = buildInfoHeader({ msg, user, config, totalCmds: totalExpanded });
      const box = formatCategoryBox(arg, cmds, prefix);
      await sendMenuFallback({
        text: `${header}\n\n${box}`,
        msg,
        reply,
        whatsapp,
        config,
        settingsRepo,
      });
    },
  },
  {
    name: 'setbanner',
    category: 'owner',
    role: 'owner',
    description: 'Ganti gambar banner menu (balas gambar dengan .setbanner)',
    async execute({ msg, reply, whatsapp, config, settingsRepo }) {
      const direct = msg.raw?.message;
      const quoted = direct?.extendedTextMessage?.contextInfo?.quotedMessage;
      const target = direct?.imageMessage
        ? msg.raw
        : quoted?.imageMessage
          ? { key: msg.raw.key, message: quoted }
          : null;

      if (!target || !whatsapp) {
        await reply('Kirim atau balas gambar dengan perintah `.setbanner`.');
        return;
      }

      const buf = await whatsapp.downloadMedia(target);
      const assetsDir = path.join(config.rootDir, 'storage', 'assets');
      fs.mkdirSync(assetsDir, { recursive: true });
      const outPath = path.join(assetsDir, 'rye-banner.png');
      fs.writeFileSync(outPath, buf);
      settingsRepo.set('menu_banner_path', outPath);
      await reply('Banner menu RYE berhasil diperbarui!');
    },
  },
];
