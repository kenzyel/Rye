import os from 'node:os';

function formatBytes(bytes) {
  const mb = bytes / (1024 * 1024);
  return mb >= 1024 ? `${(mb / 1024).toFixed(2)} GB` : `${mb.toFixed(1)} MB`;
}

export const plugins = [
  {
    name: 'alive',
    aliases: ['runtime', 'uptime'],
    category: 'info',
    description: 'Cek status aktif dan lama bot berjalan',
    async execute({ reply, bot }) {
      const started = bot.getStatus().startedAt;
      const secs = started ? Math.floor((Date.now() - started.getTime()) / 1000) : 0;
      const h = Math.floor(secs / 3600);
      const m = Math.floor((secs % 3600) / 60);
      const s = secs % 60;
      await reply(`*${bot.config.bot.name}* aktif!\nRuntime: ${h} jam ${m} menit ${s} detik | Mode: ${bot.mode}`);
    },
  },
  {
    name: 'sysinfo',
    aliases: ['serverinfo', 'os', 'cpu', 'ram', 'stats'],
    category: 'info',
    description: 'Informasi CPU, RAM, OS, dan Node.js laptop/server',
    async execute({ reply }) {
      const mem = process.memoryUsage();
      const totalMem = os.totalmem();
      const freeMem = os.freemem();
      const cpus = os.cpus();
      await reply(
        [
          '*Informasi Sistem*',
          `OS: ${os.type()} ${os.release()} (${os.arch()})`,
          `Node.js: ${process.version}`,
          `CPU: ${cpus[0]?.model || 'Unknown'} (${cpus.length} core)`,
          `RAM Sistem: ${formatBytes(totalMem - freeMem)} / ${formatBytes(totalMem)}`,
          `RAM Bot (RSS): ${formatBytes(mem.rss)}`,
        ].join('\n')
      );
    },
  },
  {
    name: 'owner',
    aliases: ['creator2'],
    category: 'info',
    description: 'Tampilkan kontak owner bot',
    async execute({ reply, config }) {
      const owners = config.bot.ownerNumbers.filter((n) => !String(n).includes('x'));
      if (owners.length === 0) {
        await reply('Nomor owner belum diatur di `.env` (`OWNER_NUMBERS`).');
        return;
      }
      await reply(`*Owner ${config.bot.name}:*\n${owners.map((o) => `- wa.me/${o}`).join('\n')}`);
    },
  },
  {
    name: 'totalfitur',
    aliases: ['jumlahfitur', 'totalcmd', 'fitur', 'allmenu', 'menuall'],
    category: 'info',
    description: 'Tampilkan ringkasan jumlah fitur per kategori',
    async execute({ reply, commandHandler, prefix }) {
      const all = commandHandler.listCommands();
      const counts = new Map();
      for (const cmd of all) {
        const c = cmd.category || 'general';
        counts.set(c, (counts.get(c) || 0) + 1);
      }
      const lines = [`*Total Fitur Aktif: ${all.length} perintah*`, ''];
      for (const [cat, total] of [...counts.entries()].sort()) {
        lines.push(`- *${cat.toUpperCase()}*: ${total} perintah (\`${prefix}menu ${cat}\`)`);
      }
      await reply(lines.join('\n'));
    },
  },
  {
    name: 'carifitur',
    aliases: ['caricmd', 'cekcmd'],
    category: 'info',
    description: 'Cari perintah berdasarkan kata kunci',
    async execute({ rawArgs, reply, commandHandler, prefix }) {
      if (!rawArgs) {
        await reply('Format: .carifitur <kata kunci>');
        return;
      }
      const q = rawArgs.toLowerCase();
      const matches = commandHandler
        .listCommands()
        .filter(
          (c) =>
            c.name.includes(q) ||
            c.description.toLowerCase().includes(q) ||
            (c.aliases || []).some((a) => a.includes(q))
        );
      if (matches.length === 0) {
        await reply(`Tidak ditemukan perintah dengan kata kunci '${rawArgs}'.`);
        return;
      }
      const list = matches
        .slice(0, 20)
        .map((c) => `- ${prefix}${c.name} [${c.category}] — ${c.description}`)
        .join('\n');
      await reply(`*Hasil Pencarian (${matches.length}):*\n${list}`);
    },
  },
  {
    name: 'cekid',
    aliases: ['id'],
    category: 'info',
    description: 'Tampilkan JID chat dan pengirim',
    async execute({ msg, reply }) {
      await reply(`Chat ID: \`${msg.chatId}\`\nSender ID: \`${msg.senderJid}\``);
    },
  },
  {
    name: 'database',
    category: 'info',
    description: 'Ringkasan statistik data tersimpan di SQLite',
    async execute({ reply, db }) {
      const count = (tbl) => db.prepare(`SELECT COUNT(*) AS c FROM ${tbl}`).get()?.c || 0;
      await reply(
        [
          '*Statistik Database SQLite*',
          `Users: ${count('users')}`,
          `Groups: ${count('groups')}`,
          `Personal Memories: ${count('personal_memories')}`,
          `Group Memories: ${count('group_memories')}`,
          `Messages: ${count('messages')}`,
          `AI Logs: ${count('ai_usage_logs')}`,
          `Store Products: ${count('store_products')}`,
        ].join('\n')
      );
    },
  },
];
