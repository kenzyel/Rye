import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

function wrapLines(text, max = 22) {
  const words = String(text || '').trim().split(/\s+/);
  const out = [];
  let line = '';
  for (const w of words) {
    if ((line + ' ' + w).trim().length > max) {
      if (line) out.push(line);
      line = w;
    } else {
      line = (line + ' ' + w).trim();
    }
  }
  if (line) out.push(line);
  return out.slice(0, 8).join('\n');
}

async function renderCardPng(mediaService, { title, body, bg, fg, accent = '#38bdf8', width = 800, height = 500 }) {
  const id = crypto.randomBytes(6).toString('hex');
  const titleFile = path.join(mediaService.tempDir, `mkr-t-${id}.txt`);
  const bodyFile = path.join(mediaService.tempDir, `mkr-b-${id}.txt`);
  const outFile = path.join(mediaService.tempDir, `mkr-${id}.png`);
  const esc = (p) => p.replace(/\\/g, '/').replace(/:/g, '\\:');

  try {
    fs.writeFileSync(titleFile, String(title).slice(0, 60), 'utf8');
    fs.writeFileSync(bodyFile, wrapLines(body, 28), 'utf8');
    const vf = [
      `drawbox=x=24:y=24:w=${width - 48}:h=${height - 48}:color=${accent}@0.85:t=4`,
      `drawtext=textfile='${esc(titleFile)}':fontcolor=${accent}:fontsize=34:x=(w-text_w)/2:y=56`,
      `drawtext=textfile='${esc(bodyFile)}':fontcolor=${fg}:fontsize=40:x=(w-text_w)/2:y=(h-text_h)/2+28:line_spacing=12`,
    ].join(',');

    await execFileAsync(
      mediaService.ffmpegPath,
      ['-y', '-f', 'lavfi', '-i', `color=c=${bg}:s=${width}x${height}:d=1`, '-vf', vf, '-frames:v', '1', outFile],
      { windowsHide: true }
    );
    return fs.readFileSync(outFile);
  } finally {
    for (const f of [titleFile, bodyFile, outFile]) {
      try { fs.unlinkSync(f); } catch {}
    }
  }
}

const MAKER_TEMPLATES = [
  // 25 Logo & Text Effects
  { name: '3dlogo', title: '3D STUDIO LOGO', bg: '#0f172a', fg: '#f8fafc', accent: '#38bdf8', cat: 'maker' },
  { name: '3dtext', title: '3D TYPOGRAPHY', bg: '#1e1b4b', fg: '#e0e7ff', accent: '#818cf8', cat: 'maker' },
  { name: 'blackpinklogo', title: 'BLACKPINK STYLE', bg: '#09090b', fg: '#f472b6', accent: '#ec4899', cat: 'gambar' },
  { name: 'bluearchivelogo', title: 'BLUE ARCHIVE', bg: '#f8fafc', fg: '#0284c7', accent: '#38bdf8', cat: 'gambar' },
  { name: 'emastulisan', title: 'GOLD EDITION', bg: '#1c1917', fg: '#fbbf24', accent: '#f59e0b', cat: 'maker' },
  { name: 'flagtext', title: 'BANNER TEXT', bg: '#7f1d1d', fg: '#ffffff', accent: '#fca5a5', cat: 'gambar' },
  { name: 'galaxystyle', title: 'GALAXY EDITION', bg: '#1e1038', fg: '#e9d5ff', accent: '#c084fc', cat: 'gambar' },
  { name: 'glitchtext', title: 'GLITCH EFFECT', bg: '#09090b', fg: '#22d3ee', accent: '#f43f5e', cat: 'gambar' },
  { name: 'glowlogo', title: 'NEON GLOW LOGO', bg: '#020617', fg: '#67e8f9', accent: '#06b6d4', cat: 'maker' },
  { name: 'glowingtext', title: 'GLOWING TEXT', bg: '#0f172a', fg: '#bef264', accent: '#84cc16', cat: 'gambar' },
  { name: 'goldlogo', title: 'LUXURY GOLD', bg: '#18181b', fg: '#fde047', accent: '#eab308', cat: 'maker' },
  { name: 'goldtext', title: 'GOLD TEXT', bg: '#1c1917', fg: '#fcd34d', accent: '#d97706', cat: 'maker' },
  { name: 'gradienttext', title: 'GRADIENT ART', bg: '#312e81', fg: '#f0abfc', accent: '#38bdf8', cat: 'gambar' },
  { name: 'luxurygold', title: 'ROYAL LUXURY', bg: '#0c0a09', fg: '#fde68a', accent: '#b45309', cat: 'gambar' },
  { name: 'metallogo', title: 'STEEL METAL', bg: '#1f2937', fg: '#e5e7eb', accent: '#9ca3af', cat: 'maker' },
  { name: 'metaltext', title: 'CHROME TEXT', bg: '#111827', fg: '#d1d5db', accent: '#6b7280', cat: 'maker' },
  { name: 'neoncity', title: 'NEON CYBER CITY', bg: '#0a0118', fg: '#f472b6', accent: '#22d3ee', cat: 'maker' },
  { name: 'neonlogo', title: 'CYBER NEON', bg: '#030712', fg: '#4ade80', accent: '#22c55e', cat: 'maker' },
  { name: 'rainytext', title: 'RAINY MOOD', bg: '#1e293b', fg: '#cbd5e1', accent: '#60a5fa', cat: 'gambar' },
  { name: 'royaltext', title: 'ROYAL CREST', bg: '#2e1065', fg: '#fde047', accent: '#a855f7', cat: 'gambar' },
  { name: 'steellogo', title: 'TITANIUM STEEL', bg: '#27272a', fg: '#f4f4f5', accent: '#a1a1aa', cat: 'maker' },
  { name: 'textlogo', title: 'BRAND LOGO', bg: '#0f172a', fg: '#ffffff', accent: '#10b981', cat: 'maker' },
  { name: 'typographytext', title: 'MODERN TYPE', bg: '#fafafa', fg: '#18181b', accent: '#f97316', cat: 'gambar' },
  { name: 'underwatertext', title: 'DEEP OCEAN', bg: '#083344', fg: '#a5f3fc', accent: '#06b6d4', cat: 'gambar' },
  { name: 'watercolortext', title: 'WATERCOLOR ART', bg: '#fff1f2', fg: '#881337', accent: '#fb7185', cat: 'gambar' },

  // 35 Quote, Certificate & Card Makers
  { name: 'animenote', title: 'ANIME NOTE', bg: '#fdf4ff', fg: '#4a044e', accent: '#d946ef', cat: 'maker' },
  { name: 'berita', aliases: ['beritamaker'], title: 'BREAKING NEWS', bg: '#7f1d1d', fg: '#ffffff', accent: '#facc15', cat: 'maker' },
  { name: 'boardquote', aliases: ['papanquote'], title: 'CHALKBOARD QUOTE', bg: '#14532d', fg: '#f0fdf4', accent: '#86efac', cat: 'maker' },
  { name: 'bookquote', aliases: ['quotebuku'], title: 'BOOK EXCERPT', bg: '#fef3c7', fg: '#451a03', accent: '#b45309', cat: 'maker' },
  { name: 'buatquotes', title: 'DAILY QUOTE', bg: '#0f172a', fg: '#f8fafc', accent: '#38bdf8', cat: 'gambar' },
  { name: 'cardquote', aliases: ['qcard'], title: 'QUOTE CARD', bg: '#18181b', fg: '#f4f4f5', accent: '#f59e0b', cat: 'maker' },
  { name: 'catatanig', aliases: ['ignote'], title: 'INSTAGRAM NOTE', bg: '#ffffff', fg: '#111827', accent: '#ec4899', cat: 'maker' },
  { name: 'certpacar', aliases: ['sertifikatpacar'], title: 'SERTIFIKAT PASANGAN', bg: '#fff1f2', fg: '#881337', accent: '#e11d48', cat: 'gambar' },
  { name: 'codesnap', title: 'CODE SNAPSHOT', bg: '#1e1e2e', fg: '#a6e3a1', accent: '#89b4fa', cat: 'gambar' },
  { name: 'fakecall', title: 'INCOMING CALL (SIMULASI)', bg: '#052e16', fg: '#dcfce7', accent: '#22c55e', cat: 'gambar' },
  { name: 'fakech', aliases: ['fakechannel'], title: 'WHATSAPP CHANNEL PREVIEW', bg: '#0b141a', fg: '#e9edef', accent: '#00a884', cat: 'maker' },
  { name: 'fakedana', title: 'SIMULASI STRUK SALDO', bg: '#0284c7', fg: '#ffffff', accent: '#bae6fd', cat: 'gambar' },
  { name: 'fakegc', aliases: ['fakegrup'], title: 'PREVIEW GRUP', bg: '#0b141a', fg: '#e9edef', accent: '#25d366', cat: 'maker' },
  { name: 'fakegopay', title: 'SIMULASI TRANSAKSI', bg: '#0369a1', fg: '#ffffff', accent: '#38bdf8', cat: 'gambar' },
  { name: 'fakeidcard', aliases: ['kartu'], title: 'MEMBER ID CARD', bg: '#1e293b', fg: '#f8fafc', accent: '#38bdf8', cat: 'gambar' },
  { name: 'fakeijazah', title: 'PIAGAM KELULUSAN (HIBURAN)', bg: '#fef9c3', fg: '#422006', accent: '#ca8a04', cat: 'gambar' },
  { name: 'fakeinsta', title: 'SOCIAL POST PREVIEW', bg: '#fafafa', fg: '#171717', accent: '#db2777', cat: 'gambar' },
  { name: 'fakektp', title: 'KARTU MEMBER RYE', bg: '#0ea5e9', fg: '#ffffff', accent: '#e0f2fe', cat: 'gambar' },
  { name: 'fakenotifwa', aliases: ['notifwa'], title: 'NOTIFIKASI PESAN', bg: '#111b21', fg: '#e9edef', accent: '#25d366', cat: 'maker' },
  { name: 'fakeovo', title: 'SIMULASI DOMPET DIGITAL', bg: '#4c1d95', fg: '#ffffff', accent: '#c4b5fd', cat: 'gambar' },
  { name: 'fakepaspor', title: 'TRAVEL PASS (HIBURAN)', bg: '#064e3b', fg: '#fde68a', accent: '#fbbf24', cat: 'gambar' },
  { name: 'faketicket', aliases: ['tiketbioskop'], title: 'CINEMA TICKET', bg: '#18181b', fg: '#fef08a', accent: '#ef4444', cat: 'gambar' },
  { name: 'faketiktok', title: 'VIDEO CARD PREVIEW', bg: '#09090b', fg: '#ffffff', accent: '#fe2c55', cat: 'maker' },
  { name: 'faketweet', title: 'POST CARD PREVIEW', bg: '#0f172a', fg: '#f8fafc', accent: '#1d9bf0', cat: 'maker' },
  { name: 'faktur', aliases: ['nota'], title: 'NOTA / FAKTUR RYE', bg: '#ffffff', fg: '#111827', accent: '#0284c7', cat: 'maker' },
  { name: 'invoicemaker', title: 'INVOICE RESMI', bg: '#f8fafc', fg: '#0f172a', accent: '#2563eb', cat: 'maker' },
  { name: 'kartunama', title: 'BUSINESS CARD', bg: '#111827', fg: '#f9fafb', accent: '#f59e0b', cat: 'gambar' },
  { name: 'kwitansi', title: 'KWITANSI PEMBAYARAN', bg: '#ecfdf5', fg: '#064e3b', accent: '#10b981', cat: 'dokumen' },
  { name: 'movieposter', aliases: ['posterfilm'], title: 'NOW SHOWING', bg: '#09090b', fg: '#f8fafc', accent: '#ef4444', cat: 'gambar' },
  { name: 'musiccard', title: 'NOW PLAYING', bg: '#121212', fg: '#ffffff', accent: '#1db954', cat: 'gambar' },
  { name: 'nasacert', aliases: ['sertifikatnasa'], title: 'SPACE EXPLORER CERT', bg: '#020617', fg: '#e2e8f0', accent: '#3b82f6', cat: 'maker' },
  { name: 'sertifikatcinta', title: 'SERTIFIKAT CINTA', bg: '#fdf2f8', fg: '#831843', accent: '#ec4899', cat: 'maker' },
  { name: 'sertifikatmvp', aliases: ['mvp'], title: 'MVP CHAMPION AWARD', bg: '#1e1b4b', fg: '#fef08a', accent: '#eab308', cat: 'gambar' },
  { name: 'spotifycard', title: 'PLAYLIST CARD', bg: '#09090b', fg: '#dcfce7', accent: '#22c55e', cat: 'gambar' },
  { name: 'wantedposter', aliases: ['wanted'], title: 'WANTED • BOUNTY', bg: '#fef3c7', fg: '#451a03', accent: '#92400e', cat: 'maker' },
];

export const plugins = MAKER_TEMPLATES.map((t) => ({
  name: t.name,
  aliases: t.aliases || [],
  category: t.cat,
  permission: 'media.use',
  cooldownMs: 3000,
  description: `Buat kartu/logo ${t.title.toLowerCase()} (.${t.name} <teks>)`,
  async execute({ rawArgs, msg, reply, whatsapp, mediaService }) {
    if (!rawArgs) {
      await reply(`Gunakan: \`.${t.name} <teks>\``);
      return;
    }
    const img = await renderCardPng(mediaService, {
      title: t.title,
      body: rawArgs,
      bg: t.bg,
      fg: t.fg,
      accent: t.accent,
    });
    await whatsapp.sendMessage(
      msg.chatId,
      { image: img, caption: `Maker *${t.name}* selesai.` },
      { quoted: msg.raw }
    );
  },
}));
