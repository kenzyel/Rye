import fs from 'node:fs';
import path from 'node:path';

/**
 * Remove expired temporary files from tempDir while preserving .gitkeep.
 * @param {string} tempDir
 * @param {number} [maxAgeMs=1800000]
 * @returns {number} Number of deleted files
 */
export function cleanTempDir(tempDir, maxAgeMs = 30 * 60 * 1000) {
  if (!fs.existsSync(tempDir)) return 0;
  const now = Date.now();
  let deleted = 0;

  for (const entry of fs.readdirSync(tempDir, { withFileTypes: true })) {
    if (!entry.isFile() || entry.name === '.gitkeep') continue;
    const fullPath = path.join(tempDir, entry.name);
    try {
      const stat = fs.statSync(fullPath);
      if (now - stat.mtimeMs >= maxAgeMs) {
        fs.unlinkSync(fullPath);
        deleted += 1;
      }
    } catch {
      // Ignore transient file lock or already-removed file
    }
  }
  return deleted;
}

/**
 * Start a periodic background cleanup timer for storage/temp.
 * @param {string} tempDir
 * @param {object} [options]
 * @returns {{ stop: () => void }}
 */
export function createTempCleaner({
  tempDir,
  intervalMs = 15 * 60 * 1000,
  maxAgeMs = 30 * 60 * 1000,
  logger,
}) {
  let timer = null;
  return {
    start() {
      if (timer) return;
      timer = setInterval(() => {
        const count = cleanTempDir(tempDir, maxAgeMs);
        if (count > 0) {
          logger?.debug(`Membersihkan ${count} file sementara di storage/temp.`);
        }
      }, intervalMs);
      timer.unref?.();
    },
    stop() {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    },
  };
}
