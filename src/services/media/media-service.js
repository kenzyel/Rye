import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import ffmpegStatic from 'ffmpeg-static';
import webp from 'node-webpmux';
import { AppError } from '../../core/error-handler.js';

const execFileAsync = promisify(execFile);

/**
 * Build WhatsApp sticker EXIF metadata buffer.
 * @param {object} [meta]
 * @param {string} [meta.packName='RYE Sticker']
 * @param {string} [meta.author='RYE Bot']
 * @returns {Buffer}
 */
export function buildStickerExif({ packName = 'RYE Sticker', author = 'RYE Bot' } = {}) {
  const json = {
    'sticker-pack-id': crypto.randomUUID(),
    'sticker-pack-name': packName,
    'sticker-pack-publisher': author,
    emojis: ['✨'],
  };
  const exifAttr = Buffer.from([
    0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00, 0x01, 0x00, 0x41, 0x57, 0x07, 0x00,
    0x00, 0x00, 0x00, 0x00, 0x16, 0x00, 0x00, 0x00,
  ]);
  const jsonBuff = Buffer.from(JSON.stringify(json), 'utf8');
  const exif = Buffer.concat([exifAttr, jsonBuff]);
  exif.writeUIntLE(jsonBuff.length, 14, 4);
  return exif;
}

/**
 * Attach WhatsApp EXIF metadata to a WebP sticker buffer.
 * @param {Buffer} webpBuffer
 * @param {object} [meta]
 * @returns {Promise<Buffer>}
 */
export async function attachStickerExif(webpBuffer, meta = {}) {
  const img = new webp.Image();
  await img.load(webpBuffer);
  img.exif = buildStickerExif(meta);
  return img.save(null);
}

/**
 * Multimedia processing service (stickers, images, audio, video) backed by FFmpeg.
 */
export class MediaService {
  /**
   * @param {object} deps
   * @param {string} deps.tempDir
   * @param {string} [deps.ffmpegPath]
   * @param {object} [deps.logger]
   */
  constructor({ tempDir, ffmpegPath = ffmpegStatic || 'ffmpeg', logger }) {
    this.tempDir = tempDir;
    this.ffmpegPath = ffmpegPath;
    this.logger = logger?.child('Media');
    fs.mkdirSync(this.tempDir, { recursive: true });
  }

  async withTempFiles(inputExt, outputExt, inputBuffer, buildArgs) {
    const id = crypto.randomBytes(6).toString('hex');
    const inPath = path.join(this.tempDir, `in-${id}.${inputExt}`);
    const outPath = path.join(this.tempDir, `out-${id}.${outputExt}`);

    try {
      fs.writeFileSync(inPath, inputBuffer);
      const args = buildArgs(inPath, outPath);
      await execFileAsync(this.ffmpegPath, ['-y', ...args], { windowsHide: true });
      return fs.readFileSync(outPath);
    } catch (err) {
      this.logger?.error('Gagal memproses media FFmpeg', { message: err?.message });
      throw new AppError(`FFmpeg error: ${err?.message}`, {
        code: 'MEDIA_PROCESS_ERROR',
        userMessage: 'Gagal memproses media. Pastikan format file valid.',
      });
    } finally {
      for (const p of [inPath, outPath]) {
        if (fs.existsSync(p)) {
          fs.rmSync(p, { force: true });
        }
      }
    }
  }

  /**
   * Convert an image buffer to a 512x512 WebP sticker with pack/author EXIF.
   */
  async imageToSticker(buffer, meta = {}) {
    const rawWebp = await this.withTempFiles('png', 'webp', buffer, (inPath, outPath) => [
      '-i',
      inPath,
      '-vf',
      'scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000',
      '-vcodec',
      'libwebp',
      '-lossless',
      '0',
      '-q:v',
      '80',
      outPath,
    ]);
    return attachStickerExif(rawWebp, meta);
  }

  /**
   * Convert a short video/GIF buffer to an animated WebP sticker.
   */
  async videoToSticker(buffer, meta = {}) {
    const rawWebp = await this.withTempFiles('mp4', 'webp', buffer, (inPath, outPath) => [
      '-i',
      inPath,
      '-t',
      '8',
      '-vf',
      'fps=15,scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000',
      '-vcodec',
      'libwebp',
      '-loop',
      '0',
      '-an',
      '-q:v',
      '65',
      outPath,
    ]);
    return attachStickerExif(rawWebp, meta);
  }

  /**
   * Convert a WebP sticker buffer back to PNG image.
   */
  async stickerToImage(webpBuffer) {
    return this.withTempFiles('webp', 'png', webpBuffer, (inPath, outPath) => [
      '-i',
      inPath,
      outPath,
    ]);
  }

  /**
   * Convert an audio buffer to OGG/Opus format for WhatsApp voice notes.
   */
  async audioToVoiceNote(buffer) {
    return this.withTempFiles('mp3', 'ogg', buffer, (inPath, outPath) => [
      '-i',
      inPath,
      '-c:a',
      'libopus',
      '-b:a',
      '64k',
      '-vbr',
      'on',
      outPath,
    ]);
  }

  /**
   * Resize/compress an image buffer to JPEG.
   */
  async compressImage(buffer, maxWidth = 1280) {
    return this.withTempFiles('png', 'jpg', buffer, (inPath, outPath) => [
      '-i',
      inPath,
      '-vf',
      `scale='min(${maxWidth},iw)':-2`,
      '-q:v',
      '5',
      outPath,
    ]);
  }

  /**
   * Extract a single JPEG thumbnail frame from a video buffer.
   */
  async extractThumbnail(videoBuffer) {
    return this.withTempFiles('mp4', 'jpg', videoBuffer, (inPath, outPath) => [
      '-i',
      inPath,
      '-ss',
      '00:00:01',
      '-vframes',
      '1',
      outPath,
    ]);
  }
}
