import { AppError } from '../../core/error-handler.js';

const PRIVATE_HOST_PATTERNS = [
  /^localhost$/i,
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[01])\./,
  /^0\.0\.0\.0$/,
  /^::1$/,
];

/**
 * Validate that a URL uses HTTP/HTTPS and does not target local/private hosts.
 * @param {string} rawUrl
 * @returns {URL}
 */
export function validatePublicHttpUrl(rawUrl) {
  let parsed;
  try {
    parsed = new URL(String(rawUrl || '').trim());
  } catch {
    throw new AppError('URL tidak valid.', {
      code: 'INVALID_URL',
      userMessage: 'Masukkan URL yang valid (contoh: https://...).',
    });
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new AppError(`Protokol tidak diizinkan: ${parsed.protocol}`, {
      code: 'UNSUPPORTED_PROTOCOL',
      userMessage: 'Hanya URL http:// atau https:// yang diizinkan.',
    });
  }

  if (PRIVATE_HOST_PATTERNS.some((re) => re.test(parsed.hostname))) {
    throw new AppError(`Host lokal/privat diblokir: ${parsed.hostname}`, {
      code: 'PRIVATE_HOST_BLOCKED',
      userMessage: 'URL mengarah ke jaringan lokal yang tidak diizinkan.',
    });
  }

  return parsed;
}

function inferMediaType(contentType = '', urlPath = '') {
  const ct = contentType.toLowerCase();
  const ext = urlPath.toLowerCase();
  if (ct.startsWith('video/') || ext.endsWith('.mp4')) return 'video';
  if (ct.startsWith('audio/') || ext.endsWith('.mp3') || ext.endsWith('.ogg')) return 'audio';
  if (ct.startsWith('image/') || /\.(png|jpe?g|webp|gif)$/.test(ext)) return 'image';
  return 'document';
}

/**
 * Modular media downloader supporting pluggable source providers.
 */
export class DownloaderService {
  /**
   * @param {object} [deps]
   * @param {number} [deps.maxBytes=52428800] Default 50 MB
   * @param {Function} [deps.fetchImpl=fetch]
   * @param {object} [deps.logger]
   */
  constructor({ maxBytes = 50 * 1024 * 1024, fetchImpl = fetch, logger } = {}) {
    this.maxBytes = maxBytes;
    this.fetchImpl = fetchImpl;
    this.logger = logger?.child('Downloader');
    this.providers = [];
    this.registerDefaultProviders();
  }

  /**
   * Register a modular downloader provider.
   * @param {{ name: string, match: (url: URL) => boolean, resolve: (url: URL, ctx: object) => Promise<object> }} provider
   */
  registerProvider(provider) {
    if (!provider?.name || typeof provider.match !== 'function' || typeof provider.resolve !== 'function') {
      throw new Error('Provider downloader harus memiliki name, match(), dan resolve().');
    }
    this.providers.unshift(provider);
  }

  registerDefaultProviders() {
    this.registerProvider({
      name: 'direct-media',
      match: (url) =>
        /\.(mp4|mp3|ogg|wav|png|jpe?g|webp|gif|pdf)$/i.test(url.pathname),
      resolve: async (url) => ({
        downloadUrl: url.toString(),
        title: url.pathname.split('/').pop() || 'media',
      }),
    });
  }

  /**
   * Find the first registered provider matching the given URL.
   * @param {URL} parsedUrl
   * @returns {object|undefined}
   */
  findProvider(parsedUrl) {
    return this.providers.find((p) => p.match(parsedUrl));
  }

  /**
   * List registered provider names.
   * @returns {string[]}
   */
  listProviders() {
    return this.providers.map((p) => p.name);
  }

  /**
   * Resolve and download media from a public URL with size-limit enforcement.
   * @param {string} rawUrl
   * @param {object} [options]
   * @returns {Promise<{ buffer: Buffer, mediaType: string, contentType: string, title: string, provider: string }>}
   */
  async download(rawUrl, options = {}) {
    const parsedUrl = validatePublicHttpUrl(rawUrl);
    const provider = this.findProvider(parsedUrl);
    if (!provider) {
      throw new AppError(`Belum ada provider untuk domain ${parsedUrl.hostname}`, {
        code: 'NO_DOWNLOADER_PROVIDER',
        userMessage: `Sumber dari ${parsedUrl.hostname} belum didukung oleh modul downloader saat ini.`,
      });
    }

    const resolved = await provider.resolve(parsedUrl, options);
    const targetUrl = validatePublicHttpUrl(resolved.downloadUrl);

    const response = await this.fetchImpl(targetUrl.toString());
    if (!response.ok) {
      throw new AppError(`Download HTTP ${response.status}`, {
        code: 'DOWNLOAD_HTTP_ERROR',
        userMessage: 'Gagal mengunduh media dari sumber target.',
      });
    }

    const declaredLength = Number.parseInt(response.headers?.get?.('content-length') || '0', 10);
    if (declaredLength > this.maxBytes) {
      throw new AppError(`Ukuran file ${declaredLength} melebihi batas ${this.maxBytes}`, {
        code: 'FILE_TOO_LARGE',
        userMessage: `Ukuran file terlalu besar (maksimal ${Math.round(this.maxBytes / 1024 / 1024)} MB).`,
      });
    }

    const arrayBuf = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuf);
    if (buffer.length > this.maxBytes) {
      throw new AppError(`Ukuran unduhan ${buffer.length} melebihi batas ${this.maxBytes}`, {
        code: 'FILE_TOO_LARGE',
        userMessage: `Ukuran file terlalu besar (maksimal ${Math.round(this.maxBytes / 1024 / 1024)} MB).`,
      });
    }

    const contentType = response.headers?.get?.('content-type') || 'application/octet-stream';
    const mediaType = resolved.mediaType || inferMediaType(contentType, targetUrl.pathname);

    return {
      buffer,
      mediaType,
      contentType,
      title: resolved.title || 'media',
      provider: provider.name,
    };
  }
}
