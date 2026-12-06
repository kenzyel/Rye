import { ALLOWED_MODES } from '../../config/config.js';
import { AppError } from '../../core/error-handler.js';

function normalizeTargetJid(raw) {
  let digits = String(raw || '').replace(/\D/g, '');
  if (digits.startsWith('0')) digits = `62${digits.slice(1)}`;
  if (!digits || digits.length < 8) {
    throw new AppError('Nomor target tidak valid.', {
      code: 'INVALID_TARGET',
      userMessage: 'Masukkan nomor WhatsApp target yang valid (contoh: 6281234567890).',
    });
  }
  return `${digits}@s.whatsapp.net`;
}

function formatRealPhoneList(users) {
  const seenPhones = new Set();
  const lines = [];
  for (const u of users) {
    const lidBase = String(u.jid || '').endsWith('@lid') ? String(u.jid).split('@')[0] : '';
    const isLidDigits = lidBase && u.phone === lidBase;
    const realPhone = !isLidDigits && u.phone ? u.phone : '';
    if (realPhone) {
      if (seenPhones.has(realPhone)) continue;
      seenPhones.add(realPhone);
    }
    const numLabel = realPhone ? `+${realPhone}` : '(menunggu nomor asli)';
    const nameLabel = u.name && u.name.trim() ? u.name.trim() : 'Tanpa Nama';
    lines.push(`${lines.length + 1}. ${numLabel} — *${nameLabel}*`);
  }
  return lines;
}

function resolveTargetFromArgsOrQuote(args, msg) {
  if (args[0]) {
    const targetJid = normalizeTargetJid(args[0]);
    const name = args.slice(1).join(' ').trim();
    return { targetJid, name };
  }
  const ctxInfo = msg.raw?.message?.extendedTextMessage?.contextInfo;
  const quotedSender = ctxInfo?.participant || ctxInfo?.remoteJid;
  if (quotedSender) return { targetJid: quotedSender, name: '' };
  return { targetJid: null, name: '' };
}

export const plugins = [
  {
    name: 'setmode',
    aliases: ['mode'],
    category: 'owner',
    permission: 'bot.mode',
    description: 'Ubah mode operasional bot',
    async execute({ args, reply, bot, settingsRepo }) {
      const nextMode = args[0]?.toLowerCase();
      if (!nextMode) {
        await reply(`Mode aktif: *${bot.mode}*\nPilihan: ${ALLOWED_MODES.join(', ')}`);
        return;
      }
      bot.setMode(nextMode);
      settingsRepo?.set('bot_mode', bot.mode);
      await reply(`Mode bot berhasil diubah ke *${bot.mode}*.`);
    },
  },
  {
    name: 'setnamabot',
    aliases: ['setnamebot', 'gantinamabot', 'gantibot'],
    category: 'owner',
    role: 'owner',
    description: 'Ubah nama tampilan bot secara permanen (.setnamabot <nama baru>)',
    async execute({ rawArgs, reply, config, bot, settingsRepo }) {
      const nextName = rawArgs.trim().slice(0, 40);
      if (!nextName) {
        return reply(`Nama bot aktif: *${config.bot.name}*\nGunakan: \`.setnamabot <nama baru>\``);
      }
      config.bot.name = nextName;
      if (bot?.config?.bot) bot.config.bot.name = nextName;
      settingsRepo?.set('bot_name', nextName);
      await reply(`✅ Nama bot berhasil diubah menjadi *${nextName}*!`);
    },
  },
  {
    name: 'setnamaowner',
    aliases: ['setnameowner', 'setownername', 'gantinamaowner'],
    category: 'owner',
    role: 'owner',
    description: 'Ubah nama tampilan Owner di menu (.setnamaowner <nama baru>)',
    async execute({ rawArgs, reply, config, settingsRepo }) {
      const nextOwner = rawArgs.trim().slice(0, 40);
      if (!nextOwner) {
        return reply(`Nama Owner aktif: *${config.bot.ownerName || 'Owner'}*\nGunakan: \`.setnamaowner <nama baru>\``);
      }
      config.bot.ownerName = nextOwner;
      settingsRepo?.set('owner_name', nextOwner);
      await reply(`✅ Nama Owner berhasil diubah menjadi *${nextOwner}*!`);
    },
  },
  {
    name: 'setrole',
    category: 'admin',
    permission: 'user.manage',
    description: 'Ubah role pengguna (admin, premium, member, guest, banned)',
    async execute({ args, reply, permissionService }) {
      const [targetRaw, roleName] = args;
      if (!targetRaw || !roleName) {
        await reply('Format: .setrole <nomor> <admin|premium|member|guest|banned>');
        return;
      }
      const normalizedRole = roleName.toLowerCase();
      if (normalizedRole === 'owner') {
        await reply('Role owner hanya dapat diatur lewat `.addowner` atau `OWNER_NUMBERS`.');
        return;
      }
      const targetJid = normalizeTargetJid(targetRaw);
      const updated = permissionService.setUserRole(targetJid, normalizedRole);
      await reply(`Role +${updated.phone} diubah menjadi *${updated.role_name}*.`);
    },
  },
  {
    name: 'whitelist',
    aliases: ['aksesmode'],
    category: 'owner',
    role: 'owner',
    description: 'Aktif/nonaktifkan mode whitelist (orang yang belum ditambahkan tidak bisa pakai fitur apa pun)',
    async execute({ args, reply, settingsRepo }) {
      const mode = (args[0] || '').toLowerCase();
      if (!['on', 'off'].includes(mode)) {
        const cur = settingsRepo.get('whitelist_mode', 'off');
        return reply(
          `*Mode Whitelist:* *${cur.toUpperCase()}*\n` +
          `• \`on\` → Pengguna baru otomatis jadi *guest* (tidak bisa akses fitur apa pun sebelum ditambah via \`.addmember\` / \`.addadmin\`).\n` +
          `• \`off\` → Pengguna baru otomatis jadi *member*.\n\nGunakan: \`.whitelist on\` atau \`.whitelist off\``
        );
      }
      settingsRepo.set('whitelist_mode', mode);
      await reply(`✅ Mode whitelist sekarang: *${mode.toUpperCase()}*`);
    },
  },
  {
    name: 'addadmin',
    category: 'owner',
    role: 'owner',
    description: 'Tambahkan Admin bot (.addadmin <nomor> [nama] atau balas chat target)',
    async execute({ args, msg, reply, permissionService }) {
      const { targetJid, name } = resolveTargetFromArgsOrQuote(args, msg);
      if (!targetJid) return reply('Format: `.addadmin <nomor> [nama]` (atau balas pesan target)');
      if (name) permissionService.ensureUser({ jid: targetJid, name });
      const updated = permissionService.setUserRole(targetJid, 'admin');
      await reply(`✅ *+${updated.phone}* (${updated.name || 'Tanpa Nama'}) ditambahkan sebagai *Admin Bot*.`);
    },
  },
  {
    name: 'deladmin',
    category: 'owner',
    role: 'owner',
    description: 'Cabut status Admin bot (.deladmin <nomor> atau balas chat target)',
    async execute({ args, msg, reply, permissionService }) {
      const { targetJid } = resolveTargetFromArgsOrQuote(args, msg);
      if (!targetJid) return reply('Format: `.deladmin <nomor>` (atau balas pesan target)');
      const updated = permissionService.setUserRole(targetJid, 'member');
      await reply(`✅ Status Admin *+${updated.phone}* dicabut (kembali ke *member*).`);
    },
  },
  {
    name: 'addmember',
    category: 'admin',
    permission: 'user.manage',
    description: 'Daftarkan nomor sebagai Member agar bisa memakai bot (.addmember <nomor> [nama])',
    async execute({ args, msg, reply, permissionService }) {
      const { targetJid, name } = resolveTargetFromArgsOrQuote(args, msg);
      if (!targetJid) return reply('Format: `.addmember <nomor> [nama]` (atau balas pesan target)');
      if (name) permissionService.ensureUser({ jid: targetJid, name });
      const updated = permissionService.setUserRole(targetJid, 'member');
      await reply(`✅ *+${updated.phone}* (${updated.name || 'Tanpa Nama'}) ditambahkan sebagai *Member*.`);
    },
  },
  {
    name: 'delmember',
    category: 'admin',
    permission: 'user.manage',
    description: 'Cabut akses Member (ubah ke guest / tanpa akses) (.delmember <nomor>)',
    async execute({ args, msg, reply, permissionService }) {
      const { targetJid } = resolveTargetFromArgsOrQuote(args, msg);
      if (!targetJid) return reply('Format: `.delmember <nomor>` (atau balas pesan target)');
      const updated = permissionService.setUserRole(targetJid, 'guest');
      await reply(`🚫 Akses *+${updated.phone}* dicabut (status sekarang: *guest* — tidak bisa pakai bot).`);
    },
  },
  {
    name: 'ban',
    category: 'admin',
    permission: 'user.manage',
    description: 'Blokir pengguna dari penggunaan bot',
    async execute({ args, msg, reply, permissionService }) {
      const [targetRaw, ...reasonParts] = args;
      if (!targetRaw) {
        await reply('Format: .ban <nomor> [alasan]');
        return;
      }
      const targetJid = normalizeTargetJid(targetRaw);
      const reason = reasonParts.join(' ') || 'Diblokir oleh admin';
      permissionService.banUser(targetJid, { reason, bannedBy: msg.senderJid });
      await reply(`Pengguna ${targetRaw} telah diblokir. Alasan: ${reason}`);
    },
  },
  {
    name: 'unban',
    category: 'admin',
    permission: 'user.manage',
    description: 'Buka blokir pengguna',
    async execute({ args, reply, permissionService }) {
      const [targetRaw] = args;
      if (!targetRaw) {
        await reply('Format: .unban <nomor>');
        return;
      }
      const targetJid = normalizeTargetJid(targetRaw);
      permissionService.unbanUser(targetJid);
      await reply(`Blokir pengguna ${targetRaw} telah dibuka.`);
    },
  },
  {
    name: 'claimowner',
    aliases: ['jadiowner'],
    category: 'owner',
    description: 'Klaim akses Owner (berfungsi jika belum ada Owner di database, atau nomor cocok dengan OWNER_NUMBERS)',
    async execute({ msg, user, reply, permissionService }) {
      if (user.role_name === 'owner') {
        return reply('Anda sudah berstatus *owner*.');
      }
      const existingOwners = permissionService.users.listByRole('owner');
      if (existingOwners.length > 0) {
        return reply(
          'Owner sudah terdaftar. Minta Owner yang ada untuk menambahkan Anda lewat `.addowner`, atau masukkan nomor Anda ke `OWNER_NUMBERS` di `.env`.'
        );
      }
      permissionService.setUserRole(msg.senderJid, 'owner');
      await reply(`Berhasil! Akun Anda (\`${msg.senderJid}\`) sekarang menjadi *Owner* RYE.`);
    },
  },
  {
    name: 'addowner',
    aliases: ['addown', 'tambahowner'],
    category: 'owner',
    role: 'owner',
    description: 'Tambahkan Owner baru (.addowner <nomor> atau balas pesan target)',
    async execute({ args, msg, reply, permissionService }) {
      const quotedSender = msg.raw?.message?.extendedTextMessage?.contextInfo?.participant;
      const targetJid = args[0] ? normalizeTargetJid(args[0]) : quotedSender;
      if (!targetJid) {
        return reply('Format: .addowner <nomor> (atau balas pesan target dengan `.addowner`)');
      }
      const updated = permissionService.setUserRole(targetJid, 'owner');
      await reply(`Pengguna *${updated.phone}* (\`${updated.jid}\`) berhasil ditambahkan sebagai *Owner*.`);
    },
  },
  {
    name: 'delowner',
    aliases: ['delown', 'hapusowner'],
    category: 'owner',
    role: 'owner',
    description: 'Hapus status Owner seseorang (.delowner <nomor> atau balas pesan target)',
    async execute({ args, msg, reply, permissionService }) {
      const quotedSender = msg.raw?.message?.extendedTextMessage?.contextInfo?.participant;
      const targetJid = args[0] ? normalizeTargetJid(args[0]) : quotedSender;
      if (!targetJid) {
        return reply('Format: .delowner <nomor> (atau balas pesan target dengan `.delowner`)');
      }
      if (targetJid === msg.senderJid) {
        return reply('Anda tidak dapat mencabut status Owner milik sendiri.');
      }
      const updated = permissionService.setUserRole(targetJid, 'member');
      await reply(`Status Owner *${updated.phone}* dicabut (kembali ke *member*).`);
    },
  },
  {
    name: 'listowner',
    aliases: ['listown', 'daftarowner'],
    category: 'owner',
    description: 'Tampilkan daftar Owner (nomor asli + nama)',
    async execute({ reply, permissionService }) {
      const owners = permissionService.users.listByRole('owner');
      const lines = formatRealPhoneList(owners);
      if (lines.length === 0) {
        return reply('Belum ada Owner terdaftar di database. Ketik `.claimowner` untuk mengklaim.');
      }
      await reply(`👑 *Daftar Owner (${lines.length})*\n${lines.join('\n')}`);
    },
  },
  {
    name: 'listadm',
    aliases: ['listbotadmin', 'botadmins'],
    category: 'admin',
    description: 'Tampilkan daftar Admin Bot (nomor asli + nama)',
    async execute({ reply, permissionService }) {
      const admins = permissionService.users.listByRole('admin');
      const lines = formatRealPhoneList(admins);
      if (lines.length === 0) {
        return reply('Belum ada Admin Bot terdaftar. Tambah dengan `.addadmin <nomor> [nama]`.');
      }
      await reply(`🛡️ *Daftar Admin Bot (${lines.length})*\n${lines.join('\n')}`);
    },
  },
  {
    name: 'listakses',
    aliases: ['listmemberbot', 'listrole'],
    category: 'admin',
    description: 'Tampilkan daftar Member & ringkasan akses (nomor asli + nama)',
    async execute({ reply, permissionService }) {
      const members = permissionService.users.listByRole('member');
      const lines = formatRealPhoneList(members);
      if (lines.length === 0) {
        return reply('Belum ada Member terdaftar. Tambah dengan `.addmember <nomor> [nama]`.');
      }
      await reply(`👥 *Daftar Member Bot (${lines.length})*\n${lines.join('\n')}`);
    },
  },
  {
    name: 'listguest',
    aliases: ['listtamu'],
    category: 'admin',
    description: 'Tampilkan daftar orang yang belum diberi akses (role guest)',
    async execute({ reply, permissionService }) {
      const guests = permissionService.users.listByRole('guest');
      const lines = formatRealPhoneList(guests);
      if (lines.length === 0) {
        return reply('Tidak ada pengguna berstatus guest.');
      }
      await reply(`🚫 *Belum Punya Akses / Guest (${lines.length})*\n${lines.join('\n')}`);
    },
  },
];
