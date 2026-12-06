import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { loadConfig } from '../src/config/config.js';

const config = loadConfig();
const dbPath = config.database.path;

if (!fs.existsSync(dbPath)) {
  console.error(`Database tidak ditemukan di: ${dbPath}`);
  process.exit(1);
}

const backupDir = path.join(path.dirname(dbPath), 'backups');
fs.mkdirSync(backupDir, { recursive: true });

const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const backupPath = path.join(backupDir, `rye-backup-${stamp}.sqlite`);

const db = new DatabaseSync(dbPath);
try {
  const escaped = backupPath.replace(/'/g, "''");
  db.exec(`VACUUM INTO '${escaped}'`);
  console.log(`Backup database berhasil dibuat: ${backupPath}`);
} finally {
  db.close();
}
