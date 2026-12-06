import fs from 'node:fs';
import path from 'node:path';
import {
  generateWAMessageFromContent,
  prepareWAMessageMedia,
  proto,
} from '@whiskeysockets/baileys';
import { AppError } from '../../core/error-handler.js';
import { attachStickerExif } from './media-service.js';

export const AUDIO_STICKER_PAYLOAD = Symbol('RYE_AUDIO_STICKER_PAYLOAD');

let patchInstalled = false;
let inspectorInstalled = false;

/**
 * Low-level protobuf wire scanner that extracts all field numbers, wire types,
 * and raw byte lengths without requiring a schema.
 * @param {Uint8Array} buf
 * @returns {Array<{ field: number, wireType: number, value?: number, length?: number, bytes?: Uint8Array }>}
 */
export function scanProtobufWire(buf) {
  const fields = [];
  let pos = 0;
  const readVarint = () => {
    let res = 0n;
    let shift = 0n;
    while (pos < buf.length) {
      const b = buf[pos++];
      res |= BigInt(b & 0x7f) << shift;
      if ((b & 0x80) === 0) break;
      shift += 7n;
    }
    return Number(res);
  };

  while (pos < buf.length) {
    const tag = readVarint();
    const field = tag >>> 3;
    const wireType = tag & 7;
    if (field === 0) break;

    if (wireType === 0) {
      fields.push({ field, wireType, value: readVarint() });
    } else if (wireType === 1) {
      pos += 8;
      fields.push({ field, wireType, length: 8 });
    } else if (wireType === 2) {
      const len = readVarint();
      const slice = buf.slice(pos, pos + len);
      pos += len;
      fields.push({ field, wireType, length: len, bytes: slice });
    } else if (wireType === 5) {
      pos += 4;
      fields.push({ field, wireType, length: 4 });
    } else {
      break;
    }
  }
  return fields;
}

function summarizeWireFields(buf, depth = 0) {
  const raw = scanProtobufWire(buf);
  return raw.map((f) => {
    const entry = { field: f.field, wireType: f.wireType };
    if (f.value !== undefined) entry.value = f.value;
    if (f.length !== undefined) entry.length = f.length;
    if (f.bytes && f.length > 0 && f.length <= 64) {
      const text = Buffer.from(f.bytes).toString('utf8');
      if (/^[\x20-\x7e\u00a0-\uffff]+$/.test(text)) {
        entry.utf8 = text;
      }
    }
    if (f.bytes && f.length > 8 && depth < 3) {
      try {
        const audio = proto.Message.AudioMessage.decode(f.bytes);
        if (audio?.mimetype || audio?.directPath || audio?.url) {
          entry.decodedAudio = {
            mimetype: audio.mimetype,
            seconds: audio.seconds,
            ptt: audio.ptt,
            directPath: audio.directPath,
            fileLength: audio.fileLength ? Number(audio.fileLength) : null,
            hasWaveform: Boolean(audio.waveform?.length),
            waveformLen: audio.waveform?.length || 0,
          };
        }
      } catch {
        // Not an AudioMessage
      }
      if (!entry.decodedAudio && (f.field === 134 || f.field === 1 || f.field === 26)) {
        try {
          entry.nested = summarizeWireFields(f.bytes, depth + 1);
        } catch {
          // Ignore non-protobuf bytes
        }
      }
    }
    return entry;
  });
}

/**
 * Hook proto.Message.decode & StickerMessage.decode to passively capture raw
 * unknown protobuf fields from incoming real WhatsApp Audio Stickers into logs/asticker-debug.json.
 * @param {string} logDir
 */
export function installAudioStickerInspector(logDir) {
  if (inspectorInstalled) return;
  inspectorInstalled = true;

  const debugFile = path.join(logDir, 'asticker-debug.json');
  const origMsgDecode = proto.Message.decode;

  proto.Message.decode = function inspectedMsgDecode(reader, length) {
    let rawBytes = null;
    try {
      if (reader instanceof Uint8Array) {
        rawBytes = reader;
      } else if (reader?.buf && typeof reader.pos === 'number') {
        const end = length === undefined ? reader.len : reader.pos + length;
        rawBytes = reader.buf.slice(reader.pos, end);
      }
    } catch {
      // Ignore inspection errors
    }

    const decoded = origMsgDecode.call(this, reader, length);

    try {
      if (rawBytes && rawBytes.length > 0) {
        const topFields = scanProtobufWire(rawBytes);
        const has134 = topFields.some((f) => f.field === 134);
        const stickerField = topFields.find((f) => f.field === 26 && f.bytes);
        const stickerHasExtra =
          stickerField &&
          scanProtobufWire(stickerField.bytes).some((f) => f.field >= 23);

        if (has134 || stickerHasExtra) {
          fs.mkdirSync(logDir, { recursive: true });
          const report = {
            capturedAt: new Date().toISOString(),
            hasField134: has134,
            stickerHasExtra: Boolean(stickerHasExtra),
            topLevelFields: summarizeWireFields(rawBytes, 0),
          };
          fs.writeFileSync(debugFile, JSON.stringify(report, null, 2), 'utf8');
        }
      }
    } catch {
      // Never disrupt normal Baileys message decoding
    }

    return decoded;
  };
}

/**
 * Idempotently hook Baileys' StickerMessage protobuf encoder so messages tagged
 * with AUDIO_STICKER_PAYLOAD append WhatsApp Sound Sticker fields (24, 25, 26).
 * Standard stickers without the symbol are completely unaffected.
 */
export function installAudioStickerEncoderPatch() {
  if (patchInstalled) return;
  patchInstalled = true;

  const originalEncode = proto.Message.StickerMessage.encode;
  proto.Message.StickerMessage.encode = function patchedStickerEncode(message, writer) {
    const w = originalEncode.call(this, message, writer);
    const extra = message?.[AUDIO_STICKER_PAYLOAD];
    if (extra && extra.audioBytes) {
      w.uint32((24 << 3) | 0).uint32(0);
      if (extra.emoji) {
        w.uint32((25 << 3) | 2).string(extra.emoji);
      }
      w.uint32((26 << 3) | 2).bytes(extra.audioBytes);
    }
    return w;
  };
}

/**
 * Convert an audio buffer into a WhatsApp-compatible OGG/Opus clip (CapCut-safe PTS).
 */
export async function prepareAudioClip(mediaService, audioBuffer, { maxSeconds = 60 } = {}) {
  return mediaService.withTempFiles('mp3', 'ogg', audioBuffer, (inPath, outPath) => [
    '-i',
    inPath,
    '-t',
    String(maxSeconds),
    '-map',
    '0:a:0',
    '-vn',
    '-af',
    'aresample=48000:async=1:first_pts=0',
    '-avoid_negative_ts',
    'make_zero',
    '-c:a',
    'libopus',
    '-b:a',
    '48k',
    '-ar',
    '48000',
    '-ac',
    '1',
    outPath,
  ]);
}

/**
 * Split a video (up to 60s) into an animated WebP sticker (loop=0 for WA player) and
 * an OGG/Opus audio clip (1x pass, CapCut-safe PTS normalization).
 */
export async function extractAudioAndStickerFromVideo(
  mediaService,
  videoBuffer,
  { packName = 'RYE Audio Sticker', author = 'RYE Bot', maxSeconds = 60 } = {}
) {
  const rawWebp = await mediaService.withTempFiles('mp4', 'webp', videoBuffer, (inPath, outPath) => [
    '-stream_loop',
    '1',
    '-i',
    inPath,
    '-t',
    String(maxSeconds),
    '-vf',
    'fps=8,scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000',
    '-vcodec',
    'libwebp',
    '-compression_level',
    '6',
    '-loop',
    '0',
    '-an',
    '-q:v',
    '35',
    outPath,
  ]);

  const stickerBuffer = await attachStickerExif(rawWebp, { packName, author });
  const audioBuffer = await mediaService.withTempFiles('mp4', 'ogg', videoBuffer, (inPath, outPath) => [
    '-i',
    inPath,
    '-t',
    String(maxSeconds),
    '-map',
    '0:a:0',
    '-vn',
    '-af',
    'aresample=48000:async=1:first_pts=0',
    '-avoid_negative_ts',
    'make_zero',
    '-c:a',
    'libopus',
    '-b:a',
    '48k',
    '-ar',
    '48000',
    '-ac',
    '1',
    outPath,
  ]);

  return { stickerBuffer, audioBuffer };
}

/**
 * Upload both WebP sticker and OGG/Opus audio via Baileys, inject protobuf
 * field 26 (AudioMessage), and relay the Audio Sticker to WhatsApp.
 */
export async function sendAudioSticker(
  whatsapp,
  jid,
  {
    stickerBuffer,
    audioBuffer,
    emoji = '🎵',
    quoted,
    prepareMediaFn = prepareWAMessageMedia,
  }
) {
  const sock = whatsapp?.sock;
  if (!sock || whatsapp.connectionState !== 'open') {
    throw new AppError('WhatsApp belum terhubung.', {
      code: 'WA_NOT_CONNECTED',
      userMessage: 'Koneksi WhatsApp belum siap.',
    });
  }

  installAudioStickerEncoderPatch();

  const upload = sock.waUploadToServer;
  const stickerMedia = await prepareMediaFn({ sticker: stickerBuffer }, { upload });
  const audioMedia = await prepareMediaFn(
    { audio: audioBuffer, mimetype: 'audio/ogg; codecs=opus', ptt: true },
    { upload }
  );

  const audioBytes = proto.Message.AudioMessage.encode(audioMedia.audioMessage).finish();
  stickerMedia.stickerMessage[AUDIO_STICKER_PAYLOAD] = {
    emoji,
    audioBytes,
  };

  const waMsg = generateWAMessageFromContent(
    jid,
    { stickerMessage: stickerMedia.stickerMessage },
    { userJid: sock.user?.id, quoted }
  );

  if (waMsg.message?.stickerMessage) {
    waMsg.message.stickerMessage[AUDIO_STICKER_PAYLOAD] = {
      emoji,
      audioBytes,
    };
  }

  await sock.relayMessage(jid, waMsg.message, { messageId: waMsg.key.id });
  return waMsg;
}
