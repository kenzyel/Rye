import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { createLogger } from '../src/utils/logger.js';
import { MediaService } from '../src/services/media/media-service.js';
import { cleanTempDir } from '../src/utils/temp-cleaner.js';

// Minimal valid 1x1 red PNG (68 bytes)
const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
);

test('MediaService converts PNG -> WebP sticker with EXIF -> PNG and compresses JPEG', async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rye-media-'));
  const logger = createLogger({ level: 'error', logDir: tempDir, context: 'MEDIATEST' });
  const media = new MediaService({ tempDir, logger });

  try {
    const stickerBuf = await media.imageToSticker(TINY_PNG, {
      packName: 'RYE Pack',
      author: 'RYE Dev',
    });
    // WebP magic bytes: RIFF....WEBP
    assert.equal(stickerBuf.subarray(0, 4).toString('ascii'), 'RIFF');
    assert.equal(stickerBuf.subarray(8, 12).toString('ascii'), 'WEBP');
    assert.ok(stickerBuf.includes(Buffer.from('RYE Pack')));

    const pngBuf = await media.stickerToImage(stickerBuf);
    assert.equal(pngBuf.subarray(1, 4).toString('ascii'), 'PNG');

    const jpgBuf = await media.compressImage(TINY_PNG);
    assert.equal(jpgBuf[0], 0xff);
    assert.equal(jpgBuf[1], 0xd8);
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test('cleanTempDir removes expired files while keeping .gitkeep', () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rye-clean-'));
  try {
    const keepFile = path.join(tempDir, '.gitkeep');
    const oldFile = path.join(tempDir, 'old.tmp');
    fs.writeFileSync(keepFile, '');
    fs.writeFileSync(oldFile, 'data');

    const past = new Date(Date.now() - 60_000);
    fs.utimesSync(oldFile, past, past);

    const deleted = cleanTempDir(tempDir, 10_000);
    assert.equal(deleted, 1);
    assert.equal(fs.existsSync(keepFile), true);
    assert.equal(fs.existsSync(oldFile), false);
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});
