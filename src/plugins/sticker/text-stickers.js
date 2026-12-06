import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { attachStickerExif } from '../../services/media/media-service.js';

const execFileAsync = promisify(execFile);

function wrapText(text, maxChars = 16) {
  const words = String(text || '').trim().split(/\s+/);
  const lines = [];
  let cur = '';
  for (const w of words) {
    if ((cur + ' ' + w).trim().length > maxChars) {
      if (cur) lines.push(cur);
      cur = w;
    } else {
      cur = (cur + ' ' + w).trim();
    }
  }
  if (cur) lines.push(cur);
  return lines.slice(0, 7).join('\n');
}

function escapeFilterPath(filePath) {
  return filePath.replace(/\\/g, '/').replace(/:/g, '\\:');
}

/**
 * Render a 512x512 text sticker WebP using FFmpeg drawtext and EXIF metadata.
 */
export async function renderTextSticker(
  mediaService,
  { text, bgColor = 'white', fontColor = 'black', fontSize = 54, packName = 'RYE Brat', author = 'RYE Bot' }
) {
  const id = crypto.randomBytes(6).toString('hex');
  const txtPath = path.join(mediaService.tempDir, `txt-${id}.txt`);
  const outPath = path.join(mediaService.tempDir, `stk-${id}.webp`);
  const wrapped = wrapText(text, fontSize > 50 ? 15 : 20);

  try {
    fs.writeFileSync(txtPath, wrapped, 'utf8');
    const escapedTxt = escapeFilterPath(txtPath);
    const vf = `drawtext=textfile='${escapedTxt}':fontcolor=${fontColor}:fontsize=${fontSize}:x=(w-text_w)/2:y=(h-text_h)/2:line_spacing=12`;

    await execFileAsync(
      mediaService.ffmpegPath,
      [
        '-y',
        '-f',
        'lavfi',
        '-i',
        `color=c=${bgColor}:s=512x512:d=1`,
        '-vf',
        vf,
        '-frames:v',
        '1',
        '-vcodec',
        'libwebp',
        '-q:v',
        '80',
        outPath,
      ],
      { windowsHide: true }
    );
    const raw = fs.readFileSync(outPath);
    return attachStickerExif(raw, { packName, author });
  } finally {
    for (const p of [txtPath, outPath]) {
      if (fs.existsSync(p)) fs.rmSync(p, { force: true });
    }
  }
}

const BRAT_THEMES = [
  { name: 'brat', aliases: ['bratwhite', 'bratsticker', 'brattext'], bg: '#ffffff', fg: '#111111', desc: 'Buat stiker teks gaya brat (latar putih)' },
  { name: 'bratgreen', aliases: ['brat2'], bg: '#8ACE00', fg: '#111111', desc: 'Buat stiker teks gaya brat hijau ikonik' },
  { name: 'bratblack', bg: '#111111', fg: '#ffffff', desc: 'Buat stiker teks gaya brat (latar hitam)' },
  { name: 'bratpink', bg: '#ff99cc', fg: '#111111', desc: 'Buat stiker teks gaya brat (latar pink)' },
  { name: 'ttp', aliases: ['teksstiker', 'stikerteks'], bg: '#1e293b', fg: '#38bdf8', desc: 'Ubah teks menjadi stiker berwarna' },
];

export const plugins = [
  ...BRAT_THEMES.map((t) => ({
    name: t.name,
    aliases: t.aliases || [],
    category: 'sticker',
    permission: 'media.use',
    cooldownMs: 2500,
    description: t.desc,
    async execute({ rawArgs, msg, reply, whatsapp, mediaService }) {
      if (!rawArgs) {
        await reply(`Format: .${t.name} <teks>`);
        return;
      }
      const webpBuf = await renderTextSticker(mediaService, {
        text: rawArgs,
        bgColor: t.bg,
        fontColor: t.fg,
      });
      if (whatsapp) {
        await whatsapp.sendMessage(msg.chatId, { sticker: webpBuf }, { quoted: msg.raw });
      } else {
        await reply(`Stiker ${t.name} dibuat (${webpBuf.length} bytes).`);
      }
    },
  })),
  {
    name: 'smeme',
    aliases: ['stickermeme'],
    category: 'sticker',
    permission: 'media.use',
    cooldownMs: 3000,
    description: 'Tambahkan teks atas|bawah pada gambar lalu jadikan stiker (.smeme atas | bawah)',
    async execute({ rawArgs, msg, reply, whatsapp, mediaService }) {
      const direct = msg.raw?.message;
      const quoted = direct?.extendedTextMessage?.contextInfo?.quotedMessage;
      const target = direct?.imageMessage
        ? msg.raw
        : quoted?.imageMessage
          ? { key: msg.raw.key, message: quoted }
          : null;

      if (!target || !rawArgs) {
        await reply('Kirim atau balas gambar dengan `.smeme teks atas | teks bawah`.');
        return;
      }

      const [topRaw, bottomRaw] = rawArgs.split('|').map((s) => s.trim());
      const buf = await whatsapp.downloadMedia(target);
      const id = crypto.randomBytes(6).toString('hex');
      const topPath = path.join(mediaService.tempDir, `top-${id}.txt`);
      const botPath = path.join(mediaService.tempDir, `bot-${id}.txt`);

      try {
        fs.writeFileSync(topPath, (topRaw || '').toUpperCase(), 'utf8');
        fs.writeFileSync(botPath, (bottomRaw || '').toUpperCase(), 'utf8');

        const filters = [
          'scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000',
        ];
        if (topRaw) {
          filters.push(
            `drawtext=textfile='${escapeFilterPath(topPath)}':fontcolor=white:borderw=4:bordercolor=black:fontsize=42:x=(w-text_w)/2:y=24`
          );
        }
        if (bottomRaw) {
          filters.push(
            `drawtext=textfile='${escapeFilterPath(botPath)}':fontcolor=white:borderw=4:bordercolor=black:fontsize=42:x=(w-text_w)/2:y=h-text_h-24`
          );
        }

        const rawWebp = await mediaService.withTempFiles('png', 'webp', buf, (inP, outP) => [
          '-i',
          inP,
          '-vf',
          filters.join(','),
          '-vcodec',
          'libwebp',
          '-q:v',
          '80',
          outP,
        ]);
        const finalSticker = await attachStickerExif(rawWebp, {
          packName: 'RYE Meme',
          author: 'RYE Bot',
        });
        await whatsapp.sendMessage(msg.chatId, { sticker: finalSticker }, { quoted: msg.raw });
      } finally {
        for (const p of [topPath, botPath]) {
          if (fs.existsSync(p)) fs.rmSync(p, { force: true });
        }
      }
    },
  },
];
