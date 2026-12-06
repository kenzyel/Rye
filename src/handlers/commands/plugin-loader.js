import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

function collectJsFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectJsFiles(fullPath));
    } else if (entry.isFile() && entry.name.endsWith('.js')) {
      results.push(fullPath);
    }
  }
  return results.sort();
}

/**
 * Dynamically load all command plugins from a directory into CommandHandler.
 * Each file may export a single plugin as `default` or an array as `plugins`.
 * @param {string} pluginsDir
 * @param {import('../../core/command-handler.js').CommandHandler} commandHandler
 * @param {object} [logger]
 * @returns {Promise<number>} Number of registered commands
 */
export async function loadPluginsFromDir(pluginsDir, commandHandler, logger) {
  const files = collectJsFiles(pluginsDir);
  let count = 0;

  for (const filePath of files) {
    const mod = await import(pathToFileURL(filePath).href);
    const list = Array.isArray(mod.plugins)
      ? mod.plugins
      : mod.default
        ? [mod.default]
        : [];

    for (const plugin of list) {
      commandHandler.register(plugin);
      count += 1;
    }
  }

  logger?.info(`Plugin dimuat: ${count} perintah dari ${files.length} file.`);
  return count;
}
