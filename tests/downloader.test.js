import test from 'node:test';
import assert from 'node:assert/strict';

import { AppError } from '../src/core/error-handler.js';
import {
  DownloaderService,
  validatePublicHttpUrl,
} from '../src/services/media/downloader-service.js';

test('validatePublicHttpUrl blocks private/local hosts and invalid protocols', () => {
  assert.throws(() => validatePublicHttpUrl('ftp://example.com/a.mp4'), AppError);
  assert.throws(() => validatePublicHttpUrl('http://localhost:8080/secret'), AppError);
  assert.throws(() => validatePublicHttpUrl('http://127.0.0.1/admin'), AppError);
  assert.throws(() => validatePublicHttpUrl('http://192.168.1.1/router'), AppError);
  assert.equal(validatePublicHttpUrl('https://cdn.example.com/clip.mp4').hostname, 'cdn.example.com');
});

test('DownloaderService supports modular providers and enforces file size limits', async () => {
  const mockFetch = async () => ({
    ok: true,
    status: 200,
    headers: {
      get: (h) => (h.toLowerCase() === 'content-type' ? 'video/mp4' : '12'),
    },
    arrayBuffer: async () => Uint8Array.from(Buffer.from('mock-mp4-bin')).buffer,
  });

  const dl = new DownloaderService({ maxBytes: 1024, fetchImpl: mockFetch });

  // Built-in direct-media provider
  const direct = await dl.download('https://example.com/demo.mp4');
  assert.equal(direct.provider, 'direct-media');
  assert.equal(direct.mediaType, 'video');
  assert.equal(direct.buffer.toString(), 'mock-mp4-bin');

  // Register custom modular provider without modifying DownloaderService
  dl.registerProvider({
    name: 'custom-video',
    match: (url) => url.hostname.endsWith('example.org'),
    resolve: async () => ({
      downloadUrl: 'https://cdn.example.org/resolved.mp4',
      title: 'custom.mp4',
    }),
  });

  const custom = await dl.download('https://example.org/watch/123');
  assert.equal(custom.provider, 'custom-video');
  assert.equal(custom.title, 'custom.mp4');

  // Enforce maxBytes limit
  const smallDl = new DownloaderService({ maxBytes: 4, fetchImpl: mockFetch });
  await assert.rejects(() => smallDl.download('https://example.com/demo.mp4'), AppError);
});
