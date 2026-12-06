import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { proto } from '@whiskeysockets/baileys';

import { MediaService } from '../src/services/media/media-service.js';
import {
  AUDIO_STICKER_PAYLOAD,
  extractAudioAndStickerFromVideo,
  installAudioStickerEncoderPatch,
  sendAudioSticker,
} from '../src/services/media/audio-sticker.js';

const execFileAsync = promisify(execFile);

test('Audio sticker protobuf patch appends fields 24, 25, 26 without breaking normal stickers', () => {
  installAudioStickerEncoderPatch();

  const normalMsg = proto.Message.StickerMessage.create({ mimetype: 'image/webp', width: 512, height: 512 });
  const normalBytes = proto.Message.StickerMessage.encode(normalMsg).finish();

  const audioMsg = proto.Message.AudioMessage.create({
    mimetype: 'audio/ogg; codecs=opus',
    seconds: 3,
  });
  const audioBytes = proto.Message.AudioMessage.encode(audioMsg).finish();

  const soundStickerMsg = proto.Message.StickerMessage.create({ mimetype: 'image/webp', width: 512, height: 512 });
  soundStickerMsg[AUDIO_STICKER_PAYLOAD] = { emoji: '🎵', audioBytes };
  const soundBytes = proto.Message.StickerMessage.encode(soundStickerMsg).finish();

  assert.ok(soundBytes.length > normalBytes.length);
  assert.ok(Buffer.from(soundBytes).includes(Buffer.from('🎵', 'utf8')));
  assert.ok(Buffer.from(soundBytes).includes(Buffer.from(audioBytes)));
});

test('extractAudioAndStickerFromVideo splits video into WebP sticker + OGG/Opus and sendAudioSticker relays it', async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rye-astk-'));
  const media = new MediaService({ tempDir });
  const sampleMp4 = path.join(tempDir, 'sample.mp4');

  try {
    await execFileAsync(
      media.ffmpegPath,
      [
        '-y',
        '-f', 'lavfi', '-i', 'color=c=blue:s=320x320:d=2',
        '-f', 'lavfi', '-i', 'sine=frequency=440:duration=2',
        '-c:v', 'libx264', '-pix_fmt', 'yuv420p',
        '-c:a', 'aac', '-shortest',
        sampleMp4,
      ],
      { windowsHide: true }
    );

    const videoBuf = fs.readFileSync(sampleMp4);
    const { stickerBuffer, audioBuffer } = await extractAudioAndStickerFromVideo(media, videoBuf, {
      packName: 'RYE Sound',
      author: 'RYE',
    });

    assert.equal(stickerBuffer.subarray(0, 4).toString('ascii'), 'RIFF');
    assert.equal(stickerBuffer.subarray(8, 12).toString('ascii'), 'WEBP');
    assert.equal(audioBuffer.subarray(0, 4).toString('ascii'), 'OggS');

    let relayedMessage = null;
    const mockWhatsapp = {
      connectionState: 'open',
      sock: {
        user: { id: '628000@s.whatsapp.net' },
        waUploadToServer: async () => ({}),
        relayMessage: async (_jid, message) => {
          relayedMessage = message;
        },
      },
    };

    const mockPrepareMedia = async (content) => {
      if (content.sticker) {
        return { stickerMessage: proto.Message.StickerMessage.create({ mimetype: 'image/webp' }) };
      }
      return {
        audioMessage: proto.Message.AudioMessage.create({
          mimetype: 'audio/ogg; codecs=opus',
          seconds: 2,
        }),
      };
    };

    await sendAudioSticker(mockWhatsapp, '628111@s.whatsapp.net', {
      stickerBuffer,
      audioBuffer,
      emoji: '🎵',
      prepareMediaFn: mockPrepareMedia,
    });

    assert.ok(relayedMessage?.stickerMessage?.[AUDIO_STICKER_PAYLOAD]);
    const encoded = proto.Message.encode(relayedMessage).finish();
    assert.ok(Buffer.from(encoded).includes(Buffer.from('🎵', 'utf8')));
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});
