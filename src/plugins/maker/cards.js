import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

function escapeFilterPath(filePath) {
  return filePath.replace(/\\/g, '/').replace(/:/g, '\\:');
}

function wrapLines(text, maxChars = 34, maxLines = 10) {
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
  return lines.slice(0, maxLines).join('\n');
}

/**
 * Render a styled PNG card locally via FFmpeg drawtext.
 */
export async function renderCardPng(
  mediaService,
  { title, body, footer = 'RYE Bot', bgColor = '#0f172a', titleColor = '#38bdf8', bodyColor = '#f8fafc', width = 900, height = 500 }
) {
  const id = crypto.randomBytes(6).toString('hex');
  const titlePath = path.join(mediaService.tempDir, `ct-${id}.txt`);
  const bodyPath = path.join(mediaService.tempDir, `cb-${id}.txt`);
  const footPath = path.join(mediaService.tempDir, `cf-${id}.txt`);
  const outPath = path.join(mediaService.tempDir, `card-${id}.png`);

  try {
    fs.writeFileSync(titlePath, String(title || '').slice(0, 60), 'utf8');
    fs.writeFileSync(bodyPath, wrapLines(body, 36, 9), 'utf8');
    fs.writeFileSync(footPath, String(footer || '').slice(0, 60), 'utf8');

    const vf = [
      `drawbox=x=32:y=32:w=${width - 64}:h=${height - 64}:color=white@0.08:t=fill`,
      `drawtext=textfile='${escapeFilterPath(titlePath)}':fontcolor=${titleColor}:fontsize=36:x=64:y=64`,
      `drawtext=textfile='${escapeFilterPath(bodyPath)}':fontcolor=${bodyColor}:fontsize=28:x=64:y=140:line_spacing=12`,
      `drawtext=textfile='${escapeFilterPath(footPath)}':fontcolor=#94a3b8:fontsize=20:x=64:y=${height - 84}`,
    ].join(',');

    await execFileAsync(
      mediaService.ffmpegPath,
      ['-y', '-f', 'lavfi', '-i', `color=c=${bgColor}:s=${width}x${height}:d=1`, '-vf', vf, '-frames:v', '1', outPath],
      { windowsHide: true }
    );
    return fs.readFileSync(outPath);
  } finally {
    for (const p of [titlePath, bodyPath, footPath, outPath]) {
      if (fs.existsSync(p)) fs.rmSync(p, { force: true });
    }
  }
}

export const plugins = [
  {
    name: 'qc',
    aliases: ['quotechat', 'quotecard', 'qcard'],
    category: 'maker',
    permission: 'media.use',
    cooldownMs: 3000,
    description: 'Buat kartu kutipan (Quote Card) bergambar (.qc <teks>)',
    async execute({ rawArgs, msg, reply, whatsapp, mediaService }) {
      if (!rawArgs) return reply('Format: .qc <teks kutipan>');
      const author = msg.pushName || msg.senderJid.split('@')[0];
      const png = await renderCardPng(mediaService, {
        title: `“${author}”`,
        body: rawArgs,
        footer: 'RYE Quote Card',
      });
      if (whatsapp) {
        await whatsapp.sendMessage(msg.chatId, { image: png }, { quoted: msg.raw });
      } else {
        await reply(`Quote card dibuat (${png.length} bytes).`);
      }
    },
  },
  {
    name: 'carbon',
    aliases: ['codesnap', 'carboncode'],
    category: 'maker',
    permission: 'media.use',
    cooldownMs: 3000,
    description: 'Buat gambar potongan kode bertema gelap (.carbon <kode>)',
    async execute({ rawArgs, msg, reply, whatsapp, mediaService }) {
      if (!rawArgs) return reply('Format: .carbon <potongan kode>');
      const png = await renderCardPng(mediaService, {
        title: '● ● ●   code.js',
        body: rawArgs,
        footer: 'RYE CodeSnap',
        bgColor: '#1e1e2e',
        titleColor: '#a6e3a1',
        bodyColor: '#cdd6f4',
      });
      if (whatsapp) {
        await whatsapp.sendMessage(msg.chatId, { image: png }, { quoted: msg.raw });
      } else {
        await reply(`Carbon image dibuat (${png.length} bytes).`);
      }
    },
  },
  {
    name: 'sertifikat',
    aliases: ['sertifikatmvp', 'fakecert'],
    category: 'maker',
    permission: 'media.use',
    cooldownMs: 3000,
    description: 'Buat sertifikat penghargaan hiburan (.sertifikat Nama | Gelar)',
    async execute({ rawArgs, msg, reply, whatsapp, mediaService }) {
      const [name, title] = String(rawArgs || '').split('|').map((s) => s.trim());
      if (!name) return reply('Format: .sertifikat Nama | Gelar (contoh: .sertifikat Budi | MVP Terbaik)');
      const png = await renderCardPng(mediaService, {
        title: 'SERTIFIKAT PENGHARGAAN',
        body: `Diberikan kepada:\n${name}\n\nAtas pencapaian:\n${title || 'Anggota Paling Aktif & Keren'}`,
        footer: `Diterbitkan oleh RYE Bot — ${new Date().toISOString().slice(0, 10)}`,
        bgColor: '#1c1917',
        titleColor: '#fbbf24',
        bodyColor: '#fef3c7',
      });
      if (whatsapp) {
        await whatsapp.sendMessage(msg.chatId, { image: png }, { quoted: msg.raw });
      } else {
        await reply(`Sertifikat dibuat (${png.length} bytes).`);
      }
    },
  },
];
