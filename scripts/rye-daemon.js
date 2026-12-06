import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const LOGS_DIR = path.join(ROOT, 'logs');
const DAEMON_PID_FILE = path.join(LOGS_DIR, 'rye-daemon.pid');
const CHILD_PID_FILE = path.join(LOGS_DIR, 'rye-bot.pid');
const LOG_FILE = path.join(LOGS_DIR, 'daemon.log');

fs.mkdirSync(LOGS_DIR, { recursive: true });

function isPidAlive(pid) {
  if (!pid || Number.isNaN(pid)) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

// Prevent duplicate background daemon
if (fs.existsSync(DAEMON_PID_FILE)) {
  const existing = Number.parseInt(fs.readFileSync(DAEMON_PID_FILE, 'utf8').trim(), 10);
  if (existing !== process.pid && isPidAlive(existing)) {
    process.exit(0);
  }
}

fs.writeFileSync(DAEMON_PID_FILE, String(process.pid), 'utf8');

function appendLog(line) {
  try {
    if (fs.existsSync(LOG_FILE) && fs.statSync(LOG_FILE).size > 5 * 1024 * 1024) {
      fs.writeFileSync(LOG_FILE, '');
    }
    fs.appendFileSync(LOG_FILE, `[${new Date().toISOString()}] ${line}\n`, 'utf8');
  } catch {
    // Ignore log errors
  }
}

let child = null;
let shuttingDown = false;

function startBot() {
  if (shuttingDown) return;
  appendLog('Memulai RYE bot di latar belakang...');

  const outFd = fs.openSync(LOG_FILE, 'a');
  child = spawn(process.execPath, [path.join(ROOT, 'src', 'index.js')], {
    cwd: ROOT,
    windowsHide: true,
    stdio: ['ignore', outFd, outFd],
    env: { ...process.env },
  });

  fs.writeFileSync(CHILD_PID_FILE, String(child.pid), 'utf8');

  child.on('exit', (code, signal) => {
    try { fs.closeSync(outFd); } catch {}
    appendLog(`RYE bot berhenti (code=${code}, signal=${signal}).`);
    if (!shuttingDown) {
      appendLog('Auto-restart dalam 3 detik...');
      setTimeout(startBot, 3000);
    }
  });
}

function cleanup() {
  shuttingDown = true;
  if (child && !child.killed) {
    try { child.kill('SIGTERM'); } catch {}
  }
  for (const f of [DAEMON_PID_FILE, CHILD_PID_FILE]) {
    try { fs.unlinkSync(f); } catch {}
  }
  process.exit(0);
}

process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);

startBot();
