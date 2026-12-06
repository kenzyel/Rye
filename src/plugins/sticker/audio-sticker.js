import fs from 'node:fs';
import path from 'node:path';
import {
  extractAudioAndStickerFromVideo,
  prepareAudioClip,
  sendAudioSticker,
} from '../../services/media/audio-sticker.js';
import { renderTextSticker } from './text-stickers.js';

function getTargetMedia(rawMsg, types) {
  const direct = rawMsg?.message;
  for (const t of types) {
    if (direct?.[t]) return { mediaMsg: rawMsg, type: t };
  }
  const quoted = direct?.extendedTextMessage?.contextInfo?.quotedMessage;
  if (quoted) {
    for (const t of types) {
      if (quoted[t]) return { mediaMsg: { key: rawMsg.key, message: quoted }, type: t };
    }
  }
  return null;
}

function getPendingVisualPath(tempDir, senderJid) {
  const safeId = String(senderJid || '').replace(/[^a-zA-Z0-9]/g, '_');
  return path.join(tempDir, `asticker-visual-${safeId}.webp`);
}

export const plugins = [
  {
    name: 'setasticker',
    aliases: ['setaudiosticker'],
    category: 'sticker',
    permission: 'media.use',
    cooldownMs: 2000,
    description: 'Simpan gambar/stiker visual sementara untuk digabung dengan audio pada .audiosticker',
    async execute({ msg, reply, whatsapp, mediaService }) {
      const target = getTargetMedia(msg.raw, ['imageMessage', 'stickerMessage']);
      if (!target || !whatsapp) {
        return reply('Kirim atau balas gambar/stiker dengan `.setasticker`, lalu balas audio/VN dengan `.audiosticker`.');
      }
      const rawBuf = await whatsapp.downloadMedia(target.mediaMsg);
      const webpBuf =
        target.type === 'stickerMessage'
          ? rawBuf
          : await mediaService.imageToSticker(rawBuf, {
              packName: 'RYE Audio Sticker',
              author: 'RYE Bot',
            });

      const outPath = getPendingVisualPath(mediaService.tempDir, msg.senderJid);
      fs.writeFileSync(outPath, webpBuf);
      await reply(
        'Visual stiker disimpan! Sekarang balas pesan *audio / voice note* (maks 60 detik) dengan perintah `.audiosticker`.'
      );
    },
  },
  {
    name: 'audiosticker',
    aliases: ['asticker', 'stikeraudio', 'soundsticker'],
    category: 'sticker',
    permission: 'media.use',
    cooldownMs: 4000,
    description:
      'Buat Audio Sticker (stiker bersuara) terbaru WA dari video pendek, audio+teks, atau audio+visual (.setasticker)',
    async execute({ rawArgs, msg, reply, whatsapp, mediaService }) {
      const target = getTargetMedia(msg.raw, ['videoMessage', 'audioMessage']);
      if (!target || !whatsapp) {
        return reply(
          [
            '*Cara Membuat Audio Sticker (Stiker Bersuara):*',
            '1. Kirim/balas *video* (maks 60 dtk) dengan `.audiosticker [pack|author]`',
            '2. Balas *audio / VN* (maks 60 dtk) dengan `.audiosticker <teks>`',
            '3. Balas *gambar/stiker* dengan `.setasticker`, lalu balas *audio / VN* dengan `.audiosticker`',
          ].join('\n')
        );
      }

      const [packName, author] = rawArgs?.includes('|')
        ? rawArgs.split('|').map((s) => s.trim())
        : ['RYE Audio Sticker', 'RYE Bot'];

      if (target.type === 'videoMessage') {
        const videoBuf = await whatsapp.downloadMedia(target.mediaMsg);
        const { stickerBuffer, audioBuffer } = await extractAudioAndStickerFromVideo(
          mediaService,
          videoBuf,
          { packName, author, maxSeconds: 60 }
        );
        await sendAudioSticker(whatsapp, msg.chatId, {
          stickerBuffer,
          audioBuffer,
          emoji: '🎵',
          quoted: msg.raw,
        });
        return;
      }

      const audioRaw = await whatsapp.downloadMedia(target.mediaMsg);
      const audioBuffer = await prepareAudioClip(mediaService, audioRaw, { maxSeconds: 60 });

      const pendingPath = getPendingVisualPath(mediaService.tempDir, msg.senderJid);
      let stickerBuffer;

      if (fs.existsSync(pendingPath)) {
        stickerBuffer = fs.readFileSync(pendingPath);
        fs.rmSync(pendingPath, { force: true });
      } else {
        const label = rawArgs && !rawArgs.includes('|') ? rawArgs : '🔊 Audio Sticker';
        stickerBuffer = await renderTextSticker(mediaService, {
          text: label,
          bgColor: '#0f172a',
          fontColor: '#38bdf8',
          packName,
          author,
        });
      }

      await sendAudioSticker(whatsapp, msg.chatId, {
        stickerBuffer,
        audioBuffer,
        emoji: '🎵',
        quoted: msg.raw,
      });
    },
  },
  {
    name: 'stikervn',
    aliases: ['svn', 'audiostickervn'],
    category: 'sticker',
    permission: 'media.use',
    cooldownMs: 4000,
    description: 'Kirim stiker animasi WebP + voice note (PTT) sinkron dari video (sesuai durasi, maks 60s)',
    async execute({ rawArgs, msg, reply, whatsapp, mediaService }) {
      const target = getTargetMedia(msg.raw, ['videoMessage']);
      if (!target || !whatsapp) {
        return reply('Kirim atau balas *video* (maks 60 dtk) dengan `.stikervn [pack|author]` untuk membuat stiker + voice note sinkron.');
      }

      const [packName, author] = rawArgs?.includes('|')
        ? rawArgs.split('|').map((s) => s.trim())
        : ['RYE Sticker', 'RYE Bot'];

      const videoBuf = await whatsapp.downloadMedia(target.mediaMsg);
      const { stickerBuffer, audioBuffer } = await extractAudioAndStickerFromVideo(
        mediaService,
        videoBuf,
        { packName, author, maxSeconds: 60 }
      );

      await whatsapp.sendMessage(msg.chatId, { sticker: stickerBuffer }, { quoted: msg.raw });
      await whatsapp.sendMessage(
        msg.chatId,
        { audio: audioBuffer, mimetype: 'audio/ogg; codecs=opus', ptt: true },
        { quoted: msg.raw }
      );
    },
  },
  {
    name: 'cekasticker',
    category: 'sticker',
    role: 'owner',
    description: 'Inspeksi protobuf & RIFF chunks dari stiker bersuara (balas stikernya dengan .cekasticker)',
    async execute({ msg, reply, config, whatsapp }) {
      const target = getTargetMedia(msg.raw, ['stickerMessage']);
      if (target && whatsapp) {
        const buf = await whatsapp.downloadMedia(target.mediaMsg);
        const chunks = [];
        if (buf.length >= 12 && buf.subarray(0, 4).toString('ascii') === 'RIFF') {
          let pos = 12;
          while (pos + 8 <= buf.length) {
            const fourcc = buf.subarray(pos, pos + 4).toString('ascii');
            const size = buf.readUInt32LE(pos + 4);
            const dataStart = pos + 8;
            const preview = buf.subarray(dataStart, Math.min(buf.length, dataStart + 48)).toString('utf8');
            chunks.push({
              fourcc,
              size,
              hexHead: buf.subarray(dataStart, Math.min(buf.length, dataStart + 16)).toString('hex'),
              asciiPreview: preview.replace(/[^\x20-\x7e]/g, '.'),
            });
            pos = dataStart + size + (size % 2);
          }
        }
        const outFile = path.join(config.logging.dir, 'asticker-chunks.json');
        fs.writeFileSync(
          outFile,
          JSON.stringify({ totalBytes: buf.length, header: buf.subarray(0, 12).toString('ascii'), chunks }, null, 2),
          'utf8'
        );
        const summary = chunks.map((c) => `- \`${c.fourcc}\`: ${c.size} bytes`).join('\n');
        return reply(
          `*RIFF Chunks Stiker (${buf.length} bytes)*\n${summary || '(Bukan RIFF/WebP)'}\n\nDetail tersimpan di \`logs/asticker-chunks.json\`.`
        );
      }

      const debugFile = path.join(config.logging.dir, 'asticker-debug.json');
      if (!fs.existsSync(debugFile)) {
        return reply(
          'Balas stiker bersuara yang BISA diputar dengan `.cekasticker` untuk membongkar isi RIFF/WebP-nya.'
        );
      }
      const data = JSON.parse(fs.readFileSync(debugFile, 'utf8'));
      await reply(
        `*Inspeksi Protobuf Terakhir*\nWaktu: ${data.capturedAt}\nField 134: ${data.hasField134}\nSticker extra field: ${data.stickerHasExtra}\n\nBalas stiker bersuara dengan \`.cekasticker\` untuk melihat isi chunk WebP-nya.`
      );
    },
  },
];
